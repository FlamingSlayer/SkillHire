const mongoose = require('mongoose');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const EmployerProfile = require('../models/EmployerProfile');
const Skill = require('../models/Skill');
const WorkerSkill = require('../models/WorkerSkill');
const Assessment = require('../models/Assessment');
const AssessmentQuestion = require('../models/AssessmentQuestion');
const Job = require('../models/Job');
const Notification = require('../models/Notification');
const Application = require('../models/Application');
const JobAssignment = require('../models/JobAssignment');
const WorkSubmission = require('../models/WorkSubmission');
const Feedback = require('../models/Feedback');
const Escrow = require('../models/Escrow');
const Dispute = require('../models/Dispute');
const Bookmark = require('../models/Bookmark');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Portfolio = require('../models/Portfolio');
const Endorsement = require('../models/Endorsement');
const ProofOfWork = require('../models/ProofOfWork');
const PracticalChallenge = require('../models/PracticalChallenge');
const AssessmentResult = require('../models/AssessmentResult');
const Report = require('../models/Report');

const seedDB = async () => {
  try {
    if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
      throw new Error('Refusing to run destructive seedDB() in production without --force flag.');
    }

    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hiring-platform');
    }
    console.log('Connected to MongoDB');

    // Clear existing data across all collections
    await Promise.all([
      User.deleteMany({}), WorkerProfile.deleteMany({}), EmployerProfile.deleteMany({}),
      Skill.deleteMany({}), WorkerSkill.deleteMany({}), Assessment.deleteMany({}),
      AssessmentQuestion.deleteMany({}), Job.deleteMany({}), Notification.deleteMany({}),
      Application.deleteMany({}), JobAssignment.deleteMany({}), WorkSubmission.deleteMany({}),
      Feedback.deleteMany({}), Escrow.deleteMany({}), Dispute.deleteMany({}),
      Bookmark.deleteMany({}), Conversation.deleteMany({}), Message.deleteMany({}),
      Portfolio.deleteMany({}), Endorsement.deleteMany({}), ProofOfWork.deleteMany({}),
      PracticalChallenge.deleteMany({}), AssessmentResult.deleteMany({}), Report.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    // ==================== SKILLS ====================
    const skillsData = [
      { name: 'JavaScript', category: 'Development' },
      { name: 'React', category: 'Development' },
      { name: 'Node.js', category: 'Development' },
      { name: 'Python', category: 'Development' },
      { name: 'Java', category: 'Development' },
      { name: 'TypeScript', category: 'Development' },
      { name: 'Angular', category: 'Development' },
      { name: 'Vue.js', category: 'Development' },
      { name: 'PHP', category: 'Development' },
      { name: 'Express.js', category: 'Development' },
      { name: 'Next.js', category: 'Development' },
      { name: 'HTML/CSS', category: 'Development' },
      { name: 'MongoDB', category: 'Database' },
      { name: 'MySQL', category: 'Database' },
      { name: 'PostgreSQL', category: 'Database' },
      { name: 'Redis', category: 'Database' },
      { name: 'Firebase', category: 'Database' },
      { name: 'Figma', category: 'Design' },
      { name: 'UI/UX Design', category: 'Design' },
      { name: 'Adobe Photoshop', category: 'Design' },
      { name: 'Adobe Illustrator', category: 'Design' },
      { name: 'Manual Testing', category: 'Testing' },
      { name: 'Selenium', category: 'Testing' },
      { name: 'API Testing', category: 'Testing' },
      { name: 'Jest', category: 'Testing' },
      { name: 'Docker', category: 'DevOps' },
      { name: 'AWS', category: 'DevOps' },
      { name: 'Git', category: 'DevOps' },
      { name: 'CI/CD', category: 'DevOps' },
      { name: 'Data Analysis', category: 'Data Science' },
      { name: 'Machine Learning', category: 'Data Science' },
      { name: 'React Native', category: 'Mobile' },
      { name: 'Flutter', category: 'Mobile' },
      { name: 'Swift', category: 'Mobile' },
      { name: 'Technical Writing', category: 'Other' },
      { name: 'Technical Support', category: 'Other' },
    ];
    const skills = await Skill.insertMany(skillsData);
    console.log(`Created ${skills.length} skills`);

    const skillMap = {};
    skills.forEach((s) => { skillMap[s.name] = s._id; });

    // ==================== ADMIN USER ====================
    const admin = await User.create({
      name: 'Admin',
      email: 'admin@hiringplatform.com',
      password: 'admin123',
      role: 'admin',
      location: 'India',
      isVerified: true,
    });
    console.log('Created admin user: admin@hiringplatform.com / admin123');

    // ==================== WORKERS ====================
    const workersData = [
      { name: 'Priya Sharma', email: 'priya@example.com', location: 'Mumbai', bio: 'Passionate frontend developer with 2 years of freelance experience.', skills: [['React', 'advanced'], ['JavaScript', 'advanced'], ['HTML/CSS', 'advanced'], ['Node.js', 'intermediate'], ['Git', 'intermediate']] },
      { name: 'Rahul Verma', email: 'rahul@example.com', location: 'Delhi', bio: 'Full-stack developer focused on MERN stack applications.', skills: [['React', 'advanced'], ['Node.js', 'advanced'], ['MongoDB', 'intermediate'], ['Express.js', 'advanced'], ['JavaScript', 'advanced'], ['TypeScript', 'intermediate']] },
      { name: 'Ananya Patel', email: 'ananya@example.com', location: 'Bangalore', bio: 'UI/UX designer and frontend developer.', skills: [['Figma', 'advanced'], ['UI/UX Design', 'advanced'], ['React', 'intermediate'], ['HTML/CSS', 'advanced'], ['JavaScript', 'intermediate']] },
      { name: 'Vikram Singh', email: 'vikram@example.com', location: 'Pune', bio: 'Backend developer specializing in Python and databases.', skills: [['Python', 'advanced'], ['MySQL', 'advanced'], ['PostgreSQL', 'intermediate'], ['Docker', 'intermediate'], ['AWS', 'beginner']] },
      { name: 'Sneha Reddy', email: 'sneha@example.com', location: 'Hyderabad', bio: 'QA engineer with expertise in automated testing.', skills: [['Manual Testing', 'advanced'], ['Selenium', 'advanced'], ['API Testing', 'advanced'], ['Jest', 'intermediate'], ['JavaScript', 'intermediate']] },
    ];

    const workers = [];
    for (const wd of workersData) {
      const user = await User.create({
        name: wd.name, email: wd.email, password: 'password123',
        role: 'worker', location: wd.location, isVerified: true,
      });

      const jobsCompletedCount = Math.floor(Math.random() * 20) + 5;
      const profile = await WorkerProfile.create({
        userId: user._id, bio: wd.bio,
        availability: 'available', preferredWorkType: 'remote',
        overallRating: (Math.random() * 1.5 + 3.5).toFixed(1),
        totalJobsAccepted: jobsCompletedCount,
        totalJobsCompleted: jobsCompletedCount,
        completionRate: Math.floor(Math.random() * 10) + 90,
        onTimeRate: Math.floor(Math.random() * 10) + 88,
        reliabilityScore: Math.floor(Math.random() * 10) + 88,
        technicalScore: (Math.random() * 1 + 4).toFixed(1),
        communicationScore: (Math.random() * 1 + 3.8).toFixed(1),
        qualityScore: (Math.random() * 1 + 4).toFixed(1),
        timelinessScore: (Math.random() * 1 + 3.8).toFixed(1),
      });

      for (const [skillName, level] of wd.skills) {
        if (skillMap[skillName]) {
          await WorkerSkill.create({
            workerId: user._id, skillId: skillMap[skillName],
            proficiencyLevel: level,
            verificationStatus: Math.random() > 0.3 ? 'assessment-verified' : 'unverified',
            assessmentScore: Math.floor(Math.random() * 30) + 70,
          });
        }
      }

      workers.push(user);
    }
    console.log(`Created ${workers.length} workers (password: password123)`);

    // ==================== EMPLOYERS ====================
    const employersData = [
      { name: 'ABC Technologies', email: 'abc@example.com', company: 'ABC Technologies', industry: 'Software Development', location: 'Mumbai' },
      { name: 'StartupHub', email: 'startup@example.com', company: 'StartupHub Inc.', industry: 'Technology', location: 'Bangalore' },
      { name: 'DesignCraft', email: 'design@example.com', company: 'DesignCraft Studio', industry: 'Design Agency', location: 'Delhi' },
    ];

    const employers = [];
    for (const ed of employersData) {
      const user = await User.create({
        name: ed.name, email: ed.email, password: 'password123',
        role: 'employer', location: ed.location, isVerified: true,
      });

      await EmployerProfile.create({
        userId: user._id, companyName: ed.company,
        industry: ed.industry,
        description: `${ed.company} is a leading ${ed.industry.toLowerCase()} company.`,
        totalJobsPosted: Math.floor(Math.random() * 10) + 3,
        overallRating: (Math.random() * 1 + 4).toFixed(1),
      });

      employers.push(user);
    }
    console.log(`Created ${employers.length} employers (password: password123)`);

    // ==================== JOBS ====================
    const jobsData = [
      { title: 'Fix React Dashboard UI Bugs', category: 'Development', desc: 'We have a dashboard built in React with several UI bugs that need fixing. Issues include misaligned components, responsive layout problems, and state management bugs.', skills: [['React', 'intermediate'], ['JavaScript', 'intermediate'], ['HTML/CSS', 'intermediate'], ['Git', 'beginner']], type: 'micro', duration: '3 days', hours: 12, budget: 5000 },
      { title: 'Build REST API for Product Management', category: 'Development', desc: 'Create a complete RESTful API for managing products with CRUD operations, authentication, pagination, and filtering.', skills: [['Node.js', 'advanced'], ['Express.js', 'advanced'], ['MongoDB', 'intermediate']], type: 'short-term', duration: '1 week', hours: 30, budget: 15000 },
      { title: 'E-Commerce Landing Page Design', category: 'Design', desc: 'Design and develop a modern, responsive landing page for an e-commerce platform with animations and conversion-optimized layout.', skills: [['Figma', 'advanced'], ['UI/UX Design', 'advanced'], ['HTML/CSS', 'advanced'], ['React', 'intermediate']], type: 'short-term', duration: '5 days', hours: 20, budget: 8000 },
      { title: 'Python Data Processing Script', category: 'Data Science', desc: 'Build a Python script to process CSV data files, clean the data, generate statistical summaries, and export results.', skills: [['Python', 'advanced'], ['Data Analysis', 'intermediate']], type: 'micro', duration: '2 days', hours: 8, budget: 3000 },
      { title: 'Automated Testing Suite Setup', category: 'Testing', desc: 'Set up a comprehensive automated testing suite using Selenium and Jest for an existing web application.', skills: [['Selenium', 'advanced'], ['Jest', 'intermediate'], ['JavaScript', 'intermediate']], type: 'short-term', duration: '1 week', hours: 25, budget: 12000 },
      { title: 'Mobile App UI Implementation', category: 'Mobile', desc: 'Convert Figma designs to React Native components for a fitness tracking mobile app.', skills: [['React Native', 'advanced'], ['JavaScript', 'advanced'], ['Figma', 'intermediate']], type: 'project-based', duration: '2 weeks', hours: 50, budget: 25000 },
    ];

    for (let i = 0; i < jobsData.length; i++) {
      const jd = jobsData[i];
      const employer = employers[i % employers.length];
      await Job.create({
        employerId: employer._id, title: jd.title, description: jd.desc,
        category: jd.category,
        requiredSkills: jd.skills.map(([name, level]) => ({ skillId: skillMap[name], level })),
        type: jd.type, duration: jd.duration, estimatedHours: jd.hours,
        budget: jd.budget, currency: '₹', workType: 'remote', status: 'open',
        deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      });
    }
    console.log(`Created ${jobsData.length} jobs`);

    // ==================== ASSESSMENTS ====================
    const jsAssessment = await Assessment.create({
      skillId: skillMap['JavaScript'], title: 'JavaScript Fundamentals',
      description: 'Test your knowledge of JavaScript basics including variables, functions, closures, and async programming.',
      type: 'mcq', timeLimit: 15, passingScore: 70, totalQuestions: 5,
    });

    await AssessmentQuestion.insertMany([
      { assessmentId: jsAssessment._id, questionText: 'What is the output of typeof null?', options: [{ text: '"null"', isCorrect: false }, { text: '"object"', isCorrect: true }, { text: '"undefined"', isCorrect: false }, { text: '"boolean"', isCorrect: false }], points: 1, difficulty: 'easy', order: 0 },
      { assessmentId: jsAssessment._id, questionText: 'Which method is used to add an element to the end of an array?', options: [{ text: 'unshift()', isCorrect: false }, { text: 'shift()', isCorrect: false }, { text: 'push()', isCorrect: true }, { text: 'pop()', isCorrect: false }], points: 1, difficulty: 'easy', order: 1 },
      { assessmentId: jsAssessment._id, questionText: 'What does "=== " check in JavaScript?', options: [{ text: 'Value only', isCorrect: false }, { text: 'Type only', isCorrect: false }, { text: 'Value and type', isCorrect: true }, { text: 'Reference', isCorrect: false }], points: 1, difficulty: 'easy', order: 2 },
      { assessmentId: jsAssessment._id, questionText: 'What is a closure in JavaScript?', options: [{ text: 'A way to close the browser', isCorrect: false }, { text: 'A function that has access to its outer scope variables even after the outer function has returned', isCorrect: true }, { text: 'A method to close database connections', isCorrect: false }, { text: 'A type of loop', isCorrect: false }], points: 1, difficulty: 'medium', order: 3 },
      { assessmentId: jsAssessment._id, questionText: 'What does the async/await syntax do?', options: [{ text: 'Makes code run faster', isCorrect: false }, { text: 'Creates new threads', isCorrect: false }, { text: 'Provides a cleaner way to work with Promises', isCorrect: true }, { text: 'Blocks the event loop', isCorrect: false }], points: 1, difficulty: 'medium', order: 4 },
    ]);

    const reactAssessment = await Assessment.create({
      skillId: skillMap['React'], title: 'React.js Essentials',
      description: 'Test your understanding of React components, hooks, state management, and the virtual DOM.',
      type: 'mcq', timeLimit: 15, passingScore: 70, totalQuestions: 5,
    });

    await AssessmentQuestion.insertMany([
      { assessmentId: reactAssessment._id, questionText: 'What hook is used for side effects in React?', options: [{ text: 'useState', isCorrect: false }, { text: 'useEffect', isCorrect: true }, { text: 'useContext', isCorrect: false }, { text: 'useReducer', isCorrect: false }], points: 1, difficulty: 'easy', order: 0 },
      { assessmentId: reactAssessment._id, questionText: 'What is the Virtual DOM?', options: [{ text: 'A real DOM copy', isCorrect: false }, { text: 'A lightweight JavaScript representation of the real DOM', isCorrect: true }, { text: 'A browser API', isCorrect: false }, { text: 'A CSS framework', isCorrect: false }], points: 1, difficulty: 'easy', order: 1 },
      { assessmentId: reactAssessment._id, questionText: 'What is the correct way to update state in React?', options: [{ text: 'state.value = newValue', isCorrect: false }, { text: 'this.state = newValue', isCorrect: false }, { text: 'Using the setter function from useState', isCorrect: true }, { text: 'Directly modifying the state object', isCorrect: false }], points: 1, difficulty: 'easy', order: 2 },
      { assessmentId: reactAssessment._id, questionText: 'What are React keys used for?', options: [{ text: 'Encryption', isCorrect: false }, { text: 'Styling', isCorrect: false }, { text: 'Helping React identify which items in a list have changed', isCorrect: true }, { text: 'API authentication', isCorrect: false }], points: 1, difficulty: 'medium', order: 3 },
      { assessmentId: reactAssessment._id, questionText: 'What is JSX?', options: [{ text: 'A programming language', isCorrect: false }, { text: 'A syntax extension that allows mixing HTML with JavaScript', isCorrect: true }, { text: 'A database query language', isCorrect: false }, { text: 'A CSS preprocessor', isCorrect: false }], points: 1, difficulty: 'easy', order: 4 },
    ]);
    console.log('Created 2 assessments with questions');

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📋 Login credentials:');
    console.log('  Admin:    admin@hiringplatform.com / admin123');
    console.log('  Worker:   priya@example.com / password123');
    console.log('  Employer: abc@example.com / password123');
    console.log('  (All workers and employers use password123)');

    if (require.main === module) {
      process.exit(0);
    }
  } catch (error) {
    console.error('Seeding error:', error);
    if (require.main === module) {
      process.exit(1);
    } else {
      throw error;
    }
  }
};

if (require.main === module) {
  seedDB();
}

module.exports = seedDB;
