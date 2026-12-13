"use client";
import { useRef, useState } from "react";
import {
  FiCheck,
  FiArrowLeft,
  FiArrowRight,
  FiFileText,
  FiUsers,
  FiShield,
  FiDollarSign,
  FiCalendar,
  FiMic,
  FiAlertCircle
} from "react-icons/fi";
import Button from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useEscrow } from "@/hooks/escrow/useEscrow";
import { usePayment } from "@/hooks/payment/usePayment";
import { useAgreements } from "@/hooks/projects/useAgreements";
import VerificationModal from "@/components/features/profile/VerificationModal";
import { getFriendlyMessage } from "@/lib/error-messages";
import { formatMoney, toNum } from "@/lib/format-money";
import { usePublicConfig } from "@/hooks/config/usePublicConfig";


// Rules shown to the owner, built from what the backend really does
const buildRules = (reviewDays: number) => [
  "Every collaborator must approve their allocation before escrow can be funded",
  "Funds stay locked in escrow until each milestone is approved",
  `After work is submitted you have ${reviewDays} day${reviewDays === 1 ? "" : "s"} to review it; with no response or dispute, payment is released automatically`,
  "A dispute freezes that payment until an admin reviews it",
];

const BG_COLORS = ["bg-primary-green", "bg-primary-blue", "bg-accent-pink", "bg-accent-yellow"];
const GRADIENT_COLORS = [
  "from-primary-green to-primary-green/80", 
  "from-primary-blue to-primary-blue/80", 
  "from-accent-pink to-accent-pink/80", 
  "from-accent-yellow to-accent-yellow/80"
];

export default function EscrowReviewSetup({ 
  onBack, 
  onContinueToApprovals,
  terms = {},
  milestones = [],
  allocations = [],
}: any) {

  const { activeProject } = useWorkspace();
    const { config } = usePublicConfig();
    const minEscrowAmount = config.escrow.minAmount;
    const projectId = activeProject?.id || "";

    const { user, refreshUser } = useAuth();
    const isVerified = Boolean(user?.identityVerified);
    const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
    const resumeAfterVerifyRef = useRef(false);

    const { useWallet } = usePayment();
    const { data: walletData } = useWallet();
    const currencySymbol = walletData?.currency === "USD" ? "$" : "₦";
  
  const { useConfigureEscrow, useUpdateEscrowTerms, useProjectEscrow } = useEscrow();
  // Check if an escrow already exists to determine if we are Creating or Editing
  const { data: existingEscrow } = useProjectEscrow(projectId);
  const isEditing = !!existingEscrow?.id;
  const configureMutation = useConfigureEscrow();

  const updateMutation = useUpdateEscrowTerms();
    
  // Select the correct mutation
  const activeMutation = isEditing ? updateMutation : configureMutation;

  const { useProjectAgreements } = useAgreements(projectId);
  const { data: apiAgreements = [] } = useProjectAgreements();
  // The backend only accepts an escrow built on a SIGNED agreement
  const signedAgreement = (apiAgreements as any[]).find((a) => a.status === "SIGNED");
  const latestAgreementId = signedAgreement?.id || "";
  const [submitError, setSubmitError] = useState<string | null>(null);

    const totalBudget = toNum(activeProject?.budget);
    // Only people being paid, not the owner or anyone with no milestone
    const collaboratorsCount = allocations.length;

    // Computed totals 
    const totalMilestonesAmount = milestones.reduce((sum: number, m: any) => sum + toNum(m.amount), 0);
    const reviewDays = parseInt(terms.reviewPeriodDays) || 7;
    const approvalRules = buildRules(reviewDays);

    // Estimate completion from the LATEST milestone date, whatever the order
    const dueTimes = milestones.map((m: any) => (m.dueDate ? new Date(m.dueDate).getTime() : NaN)).filter((t: number) => !Number.isNaN(t));
    const estCompletion = dueTimes.length
      ? new Date(Math.max(...dueTimes)).toLocaleDateString("en-US", { month: "short", year: "numeric" })
      : "TBD";
  
  const formatCurrency = (amount: number | string) => formatMoney(amount, currencySymbol);

  const runConfigureEscrow = async () => {
    setSubmitError(null);
    if (!latestAgreementId) {
      setSubmitError("Escrow can only be set up once the project agreement is signed. Sign the agreement in the Agreements tab, then come back.");
      return;
    }
    if (totalMilestonesAmount < minEscrowAmount) {
      setSubmitError(`Escrow needs a total of at least ${formatMoney(minEscrowAmount, currencySymbol)}. Your milestones add up to ${formatMoney(totalMilestonesAmount, currencySymbol)}. Go back and raise the amounts (and the project budget if it is lower).`);
      return;
    }
    try {
      const payload = {
          totalAmount: Number(totalMilestonesAmount),
          agreementId: latestAgreementId,
          reviewPeriodDays: parseInt(terms.reviewPeriodDays) || 7,
          // omitted = keep the current deadline, null = remove it (only meaningful when editing)
          fundingDeadline: terms.fundingDeadline
            ? new Date(terms.fundingDeadline).toISOString()
            : isEditing && terms.fundingDeadline === null
              ? null
              : undefined,
          milestones: milestones.map((m: any) => ({
            title: m.name,
            description: m.description || m.condition || undefined,
            amount: Number(m.amount),
            dueDate: m.dueDate || m.deadline
              ? new Date(m.dueDate || m.deadline).toISOString()
              : undefined,
            collaboratorIds: [m.assignedTo].filter(Boolean)
          }))
        }

        // Uses PUT (update) if editing, or POST (configure) if new
        await activeMutation.mutateAsync({ projectId, payload });
     
      onContinueToApprovals?.();
    } catch (error) {
      setSubmitError(getFriendlyMessage(error, "payments.escrowSave"));
    }
  };

   const handleSubmitReview = async () => {
    if (!isVerified) {
      resumeAfterVerifyRef.current = true;
      setIsVerifyModalOpen(true);
      return;
    }
    await runConfigureEscrow();
  };

  const handleVerifySuccess = async () => {
    setIsVerifyModalOpen(false);
    await refreshUser();
    if (resumeAfterVerifyRef.current) {
      resumeAfterVerifyRef.current = false;
      await runConfigureEscrow();
    }
  };
  

  return (
    <div>
        <VerificationModal
          isOpen={isVerifyModalOpen}
          onClose={() => {
            resumeAfterVerifyRef.current = false;
            setIsVerifyModalOpen(false);
          }}
          onSuccess={handleVerifySuccess}
          defaultFirstName={(user as any)?.firstName ?? ""}
          defaultLastName={(user as any)?.lastName ?? ""}
        />

        {/* Section Header */}
        <div className="flex flex-col gap-2 mb-8">
          <h2 className="font-raleway font-extrabold text-[24px] text-white tracking-[-0.6px]">
            Review Escrow Proposal
          </h2>
          <p className="font-raleway font-normal text-[14px] text-text-muted/90">
            Review all funding and payment terms before sharing.
          </p>
        </div>

        {/* Summary Mini Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full mb-6">
          
          <div className="bg-black/15 border border-white/5 rounded-[20px] p-4 flex flex-col gap-3 backdrop-blur-md">
            <div className="w-8 h-8 rounded-[14px] bg-primary-green/10 flex items-center justify-center">
               <FiDollarSign className="text-primary-green" size={16} />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-raleway font-normal text-[12px] text-text-muted/90">Total Budget</span>
              <span className="font-raleway font-bold text-[16px] text-white break-all">{formatCurrency(totalBudget)}</span>
            </div>
          </div>

          <div className="bg-black/15 border border-white/5 rounded-[20px] p-4 flex flex-col gap-3 backdrop-blur-md">
            <div className="w-8 h-8 rounded-[14px] bg-secondary-blue/10 flex items-center justify-center">
              <FiUsers className="text-secondary-blue" size={16} />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-raleway font-normal text-[12px] text-text-muted">Collaborators</span>
              <span className="font-raleway font-bold text-[16px] text-white">{collaboratorsCount} {collaboratorsCount === 1 ? "artist" : "artists"}</span>
            </div>
          </div>

          <div className="bg-black/15 border border-white/5 rounded-[20px] p-4 flex flex-col gap-3 backdrop-blur-md">
            <div className="w-8 h-8 rounded-[14px] bg-accent-pink/10 flex items-center justify-center">
              <FiMic className="text-accent-pink" size={16} />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-raleway font-normal text-[12px] text-text-muted">Milestones</span>
              <span className="font-raleway font-bold text-[16px] text-white">{milestones.length} stages</span>
            </div>
          </div>

          <div className="bg-black/15 border border-white/5 rounded-[20px] p-4 flex flex-col gap-3 backdrop-blur-md">
            <div className="w-8 h-8 rounded-[14px] bg-accent-yellow/10 flex items-center justify-center">
               <FiCalendar className="text-accent-yellow" size={16} />
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-raleway font-normal text-[12px] text-text-muted">Est. Completion</span>
              <span className="font-raleway font-bold text-[16px] text-white">{estCompletion}</span>
            </div>
          </div>

        </div>

        {/* Detailed Breakdown */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 w-full">
          
          {/* Card 1: Escrow Terms */}
          <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 flex flex-col backdrop-blur-md">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-7 h-7 rounded-[10px] bg-secondary-blue/15 flex items-center justify-center">
                <FiShield className="text-secondary-blue" size={14} />
              </div>
              <h3 className="font-raleway font-bold text-[14px] text-white">Escrow Terms</h3>
            </div>
            
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
                <span className="font-raleway font-normal text-[12px] text-text-muted">Funding Deadline</span>
              <span className="font-raleway font-semibold text-[12px] text-white">{terms.fundingDeadline ? new Date(terms.fundingDeadline).toLocaleDateString() : "Not set"}
              </span>
              </div>
              <div className="flex justify-between items-center pb-2.5 border-b border-white/5">
                <span className="font-raleway font-normal text-[12px] text-text-muted">Auto-Release Period</span>
                <span className="font-raleway font-semibold text-[12px] text-white">{reviewDays} day{reviewDays === 1 ? "" : "s"}</span>
              </div>
              <div className="flex justify-between items-center pt-1.5">
                <span className="font-raleway font-normal text-[12px] text-text-muted">Currency</span>
                <span className="font-raleway font-semibold text-[12px] text-white">{terms.currency || "NGN"}</span>
              </div>
            </div>
          </div>

          {/* Card 2: Milestone Breakdown */}
          <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 flex flex-col backdrop-blur-md">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-7 h-7 rounded-[10px] bg-primary-green/15 flex items-center justify-center">
                <FiMic className="text-primary-green" size={14} />
              </div>
              <h3 className="font-raleway font-bold text-[14px] text-white">Milestone Breakdown</h3>
            </div>
            
            <div className="flex flex-col gap-3">
              {milestones.length === 0 ? (
                <span className="text-white/50 text-[13px]">No milestones configured.</span>
                  ) : (
                milestones.map((milestone: any, index: number) => {
                const colorClass = BG_COLORS[index % BG_COLORS.length];
                  return (
                    <div key={milestone.id || index} className="flex justify-between items-center pb-2.5 border-b border-white/5">
                    <div className="flex items-center gap-2.5">
                    <div className={`w-2 h-2 rounded-full ${colorClass}`} />
                    <span className="font-raleway font-normal text-[12px] text-text-muted">{milestone.name || `Milestone ${index + 1}`}</span>
                    </div>
                    <span className="font-raleway font-bold text-[12px] text-white">{formatCurrency(milestone.amount)}</span>
                              </div>
                            );
                          })
                        )}
                        <div className="flex justify-between items-center pt-1.5">
                          <span className="font-raleway font-bold text-[12px] text-text-muted">Total</span>
                          <span className="font-raleway font-bold text-[14px] text-primary-green">{formatCurrency(totalMilestonesAmount)}</span>
                        </div>
                      </div>
                    </div>

          {/* Card 3: Collaborator Allocations */}
          <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 flex flex-col backdrop-blur-md">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-7 h-7 rounded-[10px] bg-accent-pink/15 flex items-center justify-center">
                <FiUsers className="text-accent-pink" size={14} />
              </div>
              <h3 className="font-raleway font-bold text-[14px] text-white">Collaborator Allocations</h3>
            </div>
            
            <div className="flex flex-col gap-4">
              {allocations.length === 0 ? (
                <span className="text-white/50 text-[13px]">No allocations configured.</span>
              ) : (
               allocations.map((collab: any, index: number) => {
                const gradientClass = GRADIENT_COLORS[index % GRADIENT_COLORS.length];
                  return (
                    <div key={collab.id || index} className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={collab.name} className="w-6 h-6 text-[10px]" />
                    <span className="font-raleway font-normal text-[12px] text-white/70">{collab.name}</span>
                    </div>
                    <span className="font-raleway font-bold text-[12px] text-white">{formatCurrency(collab.amount)}</span>
                    </div>
                    <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className={`h-full bg-linear-to-r ${gradientClass} rounded-full`} style={{ width: collab.share || "0%" }} />
                    </div>
                 </div>
                );
               })
              )}
            </div>
          </div>

          {/* Card 4: Approval Rules */}
          <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 flex flex-col justify-between backdrop-blur-md">
            <div>
              <div className="flex items-center gap-2 mb-5">
                <div className="w-7 h-7 rounded-[10px] bg-accent-yellow/15 flex items-center justify-center">
                  <FiFileText className="text-accent-yellow" size={14} />
                </div>
                <h3 className="font-raleway font-bold text-[14px] text-white">Approval Rules</h3>
              </div>
              
              <ul className="flex flex-col gap-3">
                {approvalRules.map((rule: string, idx: number) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <div className="w-3.5 h-3.5 shrink-0 border border-white/30 rounded-full flex items-center justify-center mt-0.75">
                      <FiCheck className="text-text-muted/70" size={8} />
                    </div>
                    <span className="font-raleway font-normal text-[12px] leading-5 text-text-muted">
                      {rule}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="w-full bg-primary-green/10 border border-primary-green/20 rounded-[14px] p-3 mt-4">
              <span className="font-raleway font-semibold text-[12px] text-primary-green">
                All collaborators must approve before escrow activation
              </span>
            </div>
          </div>

        </div>

        {!latestAgreementId && (
          <div className="mt-6 w-full bg-accent-yellow/10 border border-accent-yellow/30 rounded-[20px] p-4 flex items-start gap-3">
            <FiAlertCircle className="text-accent-yellow shrink-0 mt-0.5" size={18} />
            <span className="font-raleway font-medium text-[13px] text-white/80">
              The project agreement isn&apos;t signed yet. Escrow can only be created from a signed agreement, so sign it in the Agreements tab first.
            </span>
          </div>
        )}
        {totalBudget > 0 && Math.abs(totalMilestonesAmount - totalBudget) > 0.009 && (
          <div className="mt-6 w-full bg-primary-blue/10 border border-primary-blue/20 rounded-[20px] p-4 flex items-start gap-3">
            <FiAlertCircle className="text-secondary-blue shrink-0 mt-0.5" size={18} />
            <span className="font-raleway font-medium text-[13px] text-white/80">
              Escrow will hold {formatCurrency(totalMilestonesAmount)}, the total of your milestones, which is different from the project budget of {formatCurrency(totalBudget)}.
            </span>
          </div>
        )}
        {submitError && (
          <div className="mt-6 w-full bg-red-500/10 border border-red-500/30 rounded-[20px] p-4 flex items-start gap-3">
            <FiAlertCircle className="text-red-400 shrink-0 mt-0.5" size={18} />
            <span className="font-raleway font-medium text-[13px] text-red-200">{submitError}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-col sm:flex-row gap-5 sm:gap-0 items-center justify-between mt-12 pt-6 border-t border-white/5">
          
          <Button 
            variant="ghost"
            onClick={onBack}
            className="opacity-50 hover:opacity-100 hover:bg-white/10"
            icon={FiArrowLeft}
            iconPosition="left"
          >
            Back
          </Button>

          {/* Setup Progress Indicators */}
          <div className="hidden sm:flex items-center gap-1.5">
            <div className="w-1.75 h-1.75 bg-primary-green rounded-full" />
            <div className="w-1.75 h-1.75 bg-primary-green rounded-full" />
            <div className="w-1.75 h-1.75 bg-primary-green rounded-full" />
            <div className="w-6.75 h-1.75 bg-primary-green rounded-full" />
            <div className="w-1.75 h-1.75 bg-white/10 rounded-full" />
          </div>

          <Button 
            variant="primary"
            onClick={handleSubmitReview}
            disabled={activeMutation.isPending || !latestAgreementId}
            className="rounded-full shadow-btn-primary disabled:opacity-50"
            icon={FiArrowRight}
            iconPosition="right"
          >
            {activeMutation.isPending ? "Saving..." : "Continue"}
          </Button>

        </div>

      </div>
  );
}