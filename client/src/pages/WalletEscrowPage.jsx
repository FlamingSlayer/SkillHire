import { useState, useEffect } from 'react';
import { escrowAPI } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Wallet, Shield, ArrowUpRight, ArrowDownLeft, Clock,
  CheckCircle, AlertCircle, RefreshCw, Lock, DollarSign, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from '@/components/common/ConfirmDialog';

export default function WalletEscrowPage() {
  const { user } = useAuth();
  const [data, setData] = useState({
    walletBalance: 0,
    escrowHeld: 0,
    transactions: [],
    walletTransactions: [],
    currency: '₹',
    gateway: { gateway: 'sandbox', configured: false },
  });
  const [loading, setLoading] = useState(true);
  const [confirmReleaseJobId, setConfirmReleaseJobId] = useState(null);
  const [releasing, setReleasing] = useState(false);
  const [walletActionAmount, setWalletActionAmount] = useState('1000');
  const [payoutDestination, setPayoutDestination] = useState('UPI / Bank Account');
  const [processingWalletAction, setProcessingWalletAction] = useState(false);

  useEffect(() => {
    fetchWallet();
  }, []);

  const fetchWallet = async () => {
    try {
      setLoading(true);
      const res = await escrowAPI.getWallet();
      setData(res.data.data);
    } catch (err) {
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  };

  const handleManualRelease = async (jobId) => {
    if (!jobId) return;
    setReleasing(true);
    try {
      await escrowAPI.release(jobId);
      toast.success('Funds released to worker.');
      setConfirmReleaseJobId(null);
      fetchWallet();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not release escrow');
    } finally {
      setReleasing(false);
    }
  };

  const loadRazorpayCheckout = () =>
    new Promise((resolve) => {
      if (window.Razorpay) return resolve(true);
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handleEmployerTopUp = async (e) => {
    e.preventDefault();
    const amount = Number(walletActionAmount);
    if (!Number.isFinite(amount) || amount < 100) {
      toast.error('Enter an amount of at least ₹100');
      return;
    }
    setProcessingWalletAction(true);
    try {
      const orderRes = await escrowAPI.createTopUpOrder(amount);
      const order = orderRes.data?.data;

      if (order?.mode === 'razorpay') {
        const loaded = await loadRazorpayCheckout();
        if (!loaded || !window.Razorpay) {
          toast.error('Could not load Razorpay Checkout script');
          return;
        }
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amountPaise,
          currency: order.currency,
          name: 'SkillHire Escrow',
          description: 'Employer Operating Wallet Top-Up',
          order_id: order.orderId,
          handler: async (response) => {
            await escrowAPI.verifyTopUp({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              amount,
            });
            toast.success(`₹${amount.toLocaleString()} credited to operating wallet.`);
            fetchWallet();
          },
        });
        rzp.open();
        return;
      }

      await escrowAPI.verifyTopUp({
        orderId: order.orderId,
        paymentId: `pay_sandbox_${Date.now()}`,
        amount,
      });
      toast.success(`₹${amount.toLocaleString()} added to operating wallet (sandbox mode).`);
      fetchWallet();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Top-up failed');
    } finally {
      setProcessingWalletAction(false);
    }
  };

  const escapeHtml = (val) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const downloadEscrowInvoice = (tx) => {
    const win = window.open('', '_blank', 'width=800,height=700');
    if (!win) {
      toast.error('Allow popups to print or save invoice PDF');
      return;
    }
    const invoiceNo = `SH-${String(tx._id || '').slice(-8).toUpperCase()}`;
    const counterparty = user?.role === 'worker' ? tx.employerId?.name : tx.workerId?.name;
    win.document.write(`
      <html>
        <head>
          <title>SkillHire Escrow Invoice ${escapeHtml(invoiceNo)}</title>
          <style>
            body { font-family: Arial, sans-serif; max-width: 720px; margin: 36px auto; color: #111827; padding: 0 20px; }
            .hdr { display: flex; justify-content: space-between; border-bottom: 2px solid #111827; padding-bottom: 14px; margin-bottom: 20px; }
            .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e5e7eb; font-size: 14px; }
            .total { font-size: 18px; font-weight: bold; margin-top: 16px; display: flex; justify-content: space-between; }
            .meta { color: #6b7280; font-size: 12px; margin-top: 28px; }
          </style>
        </head>
        <body>
          <div class="hdr">
            <div><h2 style="margin:0;">SkillHire Escrow Statement</h2><p style="margin:4px 0 0;color:#6b7280;font-size:13px;">Contract Payment Receipt</p></div>
            <div style="text-align:right;font-size:13px;"><strong>Invoice #${escapeHtml(invoiceNo)}</strong><br/>${escapeHtml(new Date(tx.createdAt).toLocaleDateString())}</div>
          </div>
          <div class="row"><span>Job / Contract</span><strong>${escapeHtml(tx.jobId?.title || 'Micro Task Assignment')}</strong></div>
          ${tx.milestoneTitle ? `<div class="row"><span>Milestone</span><span>${escapeHtml(tx.milestoneTitle)}</span></div>` : ''}
          <div class="row"><span>${user?.role === 'worker' ? 'Client / Employer' : 'Specialist / Worker'}</span><span>${escapeHtml(counterparty || 'SkillHire User')}</span></div>
          <div class="row"><span>Escrow Status</span><span style="text-transform:uppercase;">${escapeHtml(tx.status)}</span></div>
          ${tx.releasedAt ? `<div class="row"><span>Released Date</span><span>${escapeHtml(new Date(tx.releasedAt).toLocaleString())}</span></div>` : ''}
          <div class="total"><span>Escrow Amount</span><span>${escapeHtml(tx.currency || '₹')}${escapeHtml(Number(tx.amount || 0).toLocaleString())}</span></div>
          <p class="meta">Generated from SkillHire Smart Escrow Ledger • Contract Ref: ${escapeHtml(tx._id)}</p>
        </body>
      </html>
    `);
    win.document.close();
    setTimeout(() => win.print(), 250);
  };

  const handleWorkerWithdraw = async (e) => {
    e.preventDefault();
    const amount = Number(walletActionAmount);
    if (!Number.isFinite(amount) || amount < 100) {
      toast.error('Minimum withdrawal is ₹100');
      return;
    }
    setProcessingWalletAction(true);
    try {
      const res = await escrowAPI.withdraw({ amount, destination: payoutDestination });
      toast.success(res.data?.message || 'Withdrawal requested');
      fetchWallet();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Withdrawal failed');
    } finally {
      setProcessingWalletAction(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-md border border-border bg-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge variant="default">Escrow Protection</Badge>
              <Badge variant="success">48h Release Window</Badge>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Escrow & Wallet Ledger
            </h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
              Contract payments lock in escrow upon assignment and release to the specialist once deliverables are approved.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchWallet}
            className="self-start md:self-center gap-2"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh Ledger
          </Button>
        </div>
      </div>

      {/* Financial Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              {user?.role === 'worker' ? 'Available Withdrawable Balance' : 'Employer Operating Balance'}
            </span>
            <Wallet className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-foreground">
              {data.currency}{data.walletBalance.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <CheckCircle size={12} className="text-emerald-400" />
              Verified & cleared funds
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              Funds Locked in Smart Escrow
            </span>
            <Lock className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold text-amber-400">
              {data.currency}{data.escrowHeld.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <Clock size={12} className="text-amber-400" />
              Released upon deliverable approval
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card sm:col-span-2 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              Protection Status
            </span>
            <Shield className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold text-foreground flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              100% Escrow Protected
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Double-sided protection against non-payment & unfulfilled tasks
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Wallet Top-Up / Withdrawal Controls */}
      {(user?.role === 'employer' || user?.role === 'worker') && (
        <Card className="border-border bg-card">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base font-semibold">
                {user.role === 'employer' ? 'Add Operating Funds' : 'Withdraw Cleared Earnings'}
              </CardTitle>
              <Badge variant="outline" className="text-xs font-mono">
                Gateway: {data.gateway?.configured ? 'Razorpay Checkout' : 'Test Mode (Unconfigured)'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={user.role === 'employer' ? handleEmployerTopUp : handleWorkerWithdraw}
              className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
            >
              <div className="flex-1 space-y-1">
                <label htmlFor="wallet-amount" className="text-xs font-medium text-muted-foreground">
                  Amount ({data.currency})
                </label>
                <input
                  id="wallet-amount"
                  type="number"
                  min={100}
                  max={500000}
                  value={walletActionAmount}
                  onChange={(e) => setWalletActionAmount(e.target.value)}
                  className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              {user.role === 'worker' && (
                <div className="flex-1 space-y-1">
                  <label htmlFor="payout-dest" className="text-xs font-medium text-muted-foreground">
                    Payout Destination
                  </label>
                  <input
                    id="payout-dest"
                    type="text"
                    value={payoutDestination}
                    onChange={(e) => setPayoutDestination(e.target.value)}
                    className="w-full h-9 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}
              <Button type="submit" disabled={processingWalletAction} className="h-9">
                {processingWalletAction
                  ? 'Processing...'
                  : user.role === 'employer'
                    ? 'Credit Wallet'
                    : 'Request Payout'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Wallet Top-Ups & Withdrawals Audit History */}
      {Array.isArray(data.walletTransactions) && data.walletTransactions.length > 0 && (
        <Card className="border-border bg-card">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-base font-semibold">
              Wallet Top-Ups & Payout History ({data.walletTransactions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="pb-2.5 font-medium">Type</th>
                    <th className="pb-2.5 font-medium">Amount</th>
                    <th className="pb-2.5 font-medium">Mode</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 font-medium">Reference</th>
                    <th className="pb-2.5 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {data.walletTransactions.map((wt) => (
                    <tr key={wt._id}>
                      <td className="py-2.5 capitalize font-medium text-foreground">{wt.type}</td>
                      <td className="py-2.5 font-semibold text-foreground">
                        {data.currency}{Number(wt.amount || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 uppercase text-muted-foreground">{wt.mode}</td>
                      <td className="py-2.5 capitalize text-muted-foreground">{wt.status}</td>
                      <td className="py-2.5 font-mono text-[11px] text-muted-foreground">
                        {wt.paymentId || wt.payoutId || wt.orderId || '-'}
                      </td>
                      <td className="py-2.5 text-muted-foreground">
                        {new Date(wt.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Transactions & Escrow Contracts Table */}
      <Card className="border-border bg-card">
        <CardHeader className="border-b border-border/50 pb-4">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <span>Escrow Contracts & Transaction Ledger</span>
            <Badge variant="outline" className="text-xs font-normal">
              {data.transactions.length} records
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {loading ? (
            <div className="py-12 text-center">
              <div className="h-6 w-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin mx-auto" />
            </div>
          ) : data.transactions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground space-y-2">
              <Shield className="mx-auto h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm">No escrow transactions found yet.</p>
              <p className="text-xs text-muted-foreground/70">
                When jobs are assigned or flash tasks claimed, transactions appear here automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="pb-3 font-medium">Job / Task Title</th>
                    <th className="pb-3 font-medium">
                      {user?.role === 'worker' ? 'Employer' : 'Worker'}
                    </th>
                    <th className="pb-3 font-medium">Amount</th>
                    <th className="pb-3 font-medium">Escrow Status</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {data.transactions.map((tx) => (
                    <tr key={tx._id} className="hover:bg-secondary/30 transition-colors">
                      <td className="py-3 font-medium text-foreground max-w-xs">
                        <div className="truncate">{tx.jobId?.title || 'Micro Task Assignment'}</div>
                        {tx.milestoneTitle && (
                          <div className="text-[11px] font-mono text-muted-foreground">
                            Milestone: {tx.milestoneTitle}
                          </div>
                        )}
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {user?.role === 'worker' ? tx.employerId?.name : tx.workerId?.name}
                      </td>
                      <td className="py-3 font-bold text-foreground">
                        {tx.currency || '₹'}{tx.amount}
                      </td>
                      <td className="py-3">
                        <Badge
                          variant="outline"
                          className={`capitalize text-[11px]
                            ${tx.status === 'held' ? 'text-amber-400 border-amber-500/30 bg-amber-500/10' :
                              tx.status === 'released' ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' :
                              tx.status === 'disputed' ? 'text-rose-400 border-rose-500/30 bg-rose-500/10' :
                              'text-muted-foreground'}`}
                        >
                          {tx.status === 'held' ? 'Locked in Escrow' :
                           tx.status === 'released' ? 'Released to Worker' :
                           tx.status === 'disputed' ? 'Disputed' : tx.status}
                        </Badge>
                      </td>
                      <td className="py-3 text-muted-foreground">
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => downloadEscrowInvoice(tx)}
                            className="h-7 px-2 text-xs gap-1"
                            title="Print or save PDF invoice"
                          >
                            <FileText size={12} /> Invoice
                          </Button>
                          {user?.role === 'employer' && tx.status === 'held' && tx.jobId?._id && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                tx.milestoneIndex !== null && tx.milestoneIndex !== undefined
                                  ? escrowAPI
                                      .releaseMilestone(tx.jobId._id, tx.milestoneIndex)
                                      .then(() => {
                                        toast.success('Milestone released!');
                                        fetchWallet();
                                      })
                                      .catch((e) => toast.error(e.response?.data?.message || 'Release failed'))
                                  : setConfirmReleaseJobId(tx.jobId._id)
                              }
                              className="h-7 text-xs"
                            >
                              {tx.milestoneTitle ? 'Release Milestone' : 'Release Payout'}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
      <ConfirmDialog
        open={!!confirmReleaseJobId}
        onOpenChange={(open) => { if (!open) setConfirmReleaseJobId(null); }}
        title="Release escrow payout?"
        description="This immediately transfers the locked escrow funds to the worker's wallet balance and cannot be reversed."
        confirmText="Release Payout"
        loading={releasing}
        onConfirm={() => handleManualRelease(confirmReleaseJobId)}
      />
    </div>
  );
}
