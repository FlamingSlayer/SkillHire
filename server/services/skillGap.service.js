const Job = require('../models/Job');
const WorkerSkill = require('../models/WorkerSkill');
const Skill = require('../models/Skill');

/**
 * Analyze skill gaps for a worker
 * Compares worker's skills against in-demand skills from open jobs
 */
const analyzeSkillGaps = async (workerId) => {
  try {
    // Get worker's current skills
    const workerSkills = await WorkerSkill.find({ workerId }).populate('skillId');
    const validWorkerSkills = workerSkills.filter((ws) => ws.skillId && ws.skillId._id);
    const workerSkillIds = validWorkerSkills.map((ws) => ws.skillId._id.toString());
    const workerSkillMap = {};
    validWorkerSkills.forEach((ws) => {
      workerSkillMap[ws.skillId._id.toString()] = {
        name: ws.skillId.name,
        category: ws.skillId.category,
        level: ws.proficiencyLevel,
        verified: ws.verificationStatus !== 'unverified',
      };
    });

    // Analyze open jobs to find in-demand skills
    const openJobs = await Job.find({ status: 'open', visibility: 'public' })
      .populate('requiredSkills.skillId');

    // Count skill demand and average budget
    const skillDemand = {};
    openJobs.forEach((job) => {
      job.requiredSkills.forEach((rs) => {
        if (!rs.skillId) return;
        const skillId = rs.skillId._id.toString();
        if (!skillDemand[skillId]) {
          skillDemand[skillId] = {
            skill: rs.skillId,
            demandCount: 0,
            totalBudget: 0,
            levels: [],
          };
        }
        skillDemand[skillId].demandCount++;
        skillDemand[skillId].totalBudget += job.budget || 0;
        skillDemand[skillId].levels.push(rs.level);
      });
    });

    // Categorize skills
    const missingSkills = [];
    const upgradeSkills = [];
    const strongSkills = [];

    const levelValues = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 };
    const levelLabels = { 1: 'beginner', 2: 'intermediate', 3: 'advanced', 4: 'expert' };

    Object.entries(skillDemand).forEach(([skillId, data]) => {
      // Most commonly required level for this skill
      const levelCounts = {};
      data.levels.forEach((l) => {
        levelCounts[l] = (levelCounts[l] || 0) + 1;
      });
      const mostDemandedLevel = Object.entries(levelCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'intermediate';
      const avgBudget = Math.round(data.totalBudget / data.demandCount);

      if (!workerSkillIds.includes(skillId)) {
        // Worker doesn't have this skill at all
        missingSkills.push({
          skillId,
          name: data.skill.name,
          category: data.skill.category,
          demandCount: data.demandCount,
          avgBudget,
          recommendedLevel: mostDemandedLevel,
          potentialJobs: data.demandCount,
          type: 'missing',
        });
      } else {
        const workerSkill = workerSkillMap[skillId];
        const workerLevel = levelValues[workerSkill.level] || 1;
        const demandedLevel = levelValues[mostDemandedLevel] || 2;

        if (workerLevel < demandedLevel) {
          // Worker has skill but at lower level
          upgradeSkills.push({
            skillId,
            name: data.skill.name,
            category: data.skill.category,
            currentLevel: workerSkill.level,
            recommendedLevel: mostDemandedLevel,
            demandCount: data.demandCount,
            avgBudget,
            verified: workerSkill.verified,
            potentialJobs: data.demandCount,
            type: 'upgrade',
          });
        } else {
          // Worker meets or exceeds demand
          strongSkills.push({
            skillId,
            name: data.skill.name,
            category: data.skill.category,
            currentLevel: workerSkill.level,
            demandCount: data.demandCount,
            avgBudget,
            verified: workerSkill.verified,
            type: 'strong',
          });
        }
      }
    });

    // Sort by demand count (most in-demand first)
    missingSkills.sort((a, b) => b.demandCount - a.demandCount);
    upgradeSkills.sort((a, b) => b.demandCount - a.demandCount);
    strongSkills.sort((a, b) => b.demandCount - a.demandCount);

    // Calculate summary stats
    const totalDemandedSkills = Object.keys(skillDemand).length;
    const coveredSkills = strongSkills.length + upgradeSkills.length;
    const coveragePercentage = totalDemandedSkills > 0
      ? Math.round((strongSkills.length / totalDemandedSkills) * 100)
      : 0;

    const potentialEarningsBoost = missingSkills.slice(0, 5).reduce((sum, s) => sum + s.avgBudget, 0);

    return {
      summary: {
        totalInDemandSkills: totalDemandedSkills,
        skillsCovered: coveredSkills,
        skillsMissing: missingSkills.length,
        skillsToUpgrade: upgradeSkills.length,
        strongSkillCount: strongSkills.length,
        coveragePercentage,
        potentialEarningsBoost,
        totalOpenJobs: openJobs.length,
      },
      missingSkills: missingSkills.slice(0, 15),
      upgradeSkills: upgradeSkills.slice(0, 10),
      strongSkills: strongSkills.slice(0, 10),
    };
  } catch (error) {
    console.error('Error analyzing skill gaps:', error);
    return {
      summary: {
        totalInDemandSkills: 0,
        skillsCovered: 0,
        skillsMissing: 0,
        skillsToUpgrade: 0,
        strongSkillCount: 0,
        coveragePercentage: 0,
        potentialEarningsBoost: 0,
        totalOpenJobs: 0,
      },
      missingSkills: [],
      upgradeSkills: [],
      strongSkills: [],
    };
  }
};

module.exports = { analyzeSkillGaps };
