"use client";
import { useState, useEffect, Suspense, useRef, useMemo } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import paymentService from "@/services/payment.service";
import PaymentFlowLayout from "@/components/features/workspace/payments/PaymentFlowLayout";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useAuth } from "@/context/AuthContext";
import { useEscrow } from "@/hooks/escrow/useEscrow";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getFriendlyMessage } from "@/lib/error-messages";
import { toNum } from "@/lib/format-money";


// Initial Setup & Overview
import PaymentSetup from "@/components/features/workspace/payments/payment-setup/PaymentSetup";
import PaymentOverview from "@/components/features/workspace/payments/payment-overview/PaymentOverview";

// Overview Sub-Views
import TransactionsView from "@/components/features/workspace/payments/payment-overview/TransactionsView";

// Wallet & Escrow Funding Flow
import FundWalletSetup from "@/components/features/workspace/payments/payment-setup/FundWalletSetup";
import FundWalletSuccess from "@/components/features/workspace/payments/payment-setup/FundWalletSuccess";
import FundEscrowSetup from "@/components/features/workspace/payments/payment-setup/FundEscrowSetup";

// Escrow Terms & Configuration Flow
import EscrowTermsSetup from "@/components/features/workspace/payments/escrow-terms/EscrowTermsSetup";
import EscrowMilestonesSetup from "@/components/features/workspace/payments/escrow-terms/EscrowMilestonesSetup";
import EscrowAllocationSetup from "@/components/features/workspace/payments/escrow-terms/EscrowAllocationSetup";
import EscrowReviewSetup from "@/components/features/workspace/payments/escrow-terms/EscrowReviewSetup";
import CollaboratorEscrowReview from "@/components/features/workspace/payments/escrow-terms/CollaboratorEscrowReview";
import EscrowFundingSetup from "@/components/features/workspace/payments/escrow-terms/EscrowFundingSetup";

export type PaymentFlowStep = 
  | "setup_start"
  | "fund_wallet"
  | "fund_wallet_success"
  | "fund_escrow"
  | "escrow_terms"
  | "escrow_milestones"
  | "escrow_allocations"
  | "escrow_review"
  | "escrow_approvals"
  | "escrow_funding"
  | "overview"
  | "transactions";

  export interface MilestoneData {
    id: number;
    colorBg: string;
    colorText: string;
    name: string;
    amount: string | number;
    condition: string;
    assignedTo: string;
    dueDate: Date | null;
  }

const COLOR_MAP = [
  { bg: "from-primary-green to-primary-green/80", text: "text-primary-green" },
  { bg: "from-primary-blue to-primary-blue/80", text: "text-primary-blue" },
  { bg: "from-accent-pink to-accent-pink/80", text: "text-accent-pink" },
  { bg: "from-accent-yellow to-accent-yellow/80", text: "text-accent-yellow" }
];

function PaymentsWizard() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { activeProject } = useWorkspace();
  const projectBudget = toNum(activeProject?.budget);
  const { user } = useAuth();
  const { useEscrowStatus, useProjectEscrow } = useEscrow();
  
  const projectId = activeProject?.id || "";
  const { data: escrowStatusData } = useEscrowStatus(projectId);
  // Full escrow (milestones + collaborators), used to prefill the editor when terms are edited
  const { data: escrowFull } = useProjectEscrow(projectId);
  
  const ownerId = activeProject?.owner?.id || (activeProject as any)?.ownerId;
  const isOwner = user?.id === ownerId;
  
    // Read initial state from URL to prevent brief flashing of setup_start
    const statusParam = searchParams.get("status");
    const transactionId = searchParams.get("transaction_id");
    const isSuccessfulRedirect = (statusParam === "successful" || statusParam === "completed") && transactionId;

    const verificationLock = useRef(false);
    const [verifyError, setVerifyError] = useState<string | null>(null);
    
    const [currentStep, setCurrentStep] = useState<PaymentFlowStep>(
      isSuccessfulRedirect ? "fund_wallet_success" : "overview"
    );
  
    // Clean the URL upon successful redirect interception
    useEffect(() => {
      if (isSuccessfulRedirect && !verificationLock.current) {
        verificationLock.current = true; // Lock it instantly
            
      // Move UI to the success screen
      setCurrentStep("fund_wallet_success");
            
      paymentService.verifyFunding(transactionId)
        .then(() => {
          setVerifyError(null);
        })
        .catch((err) => {
          setVerifyError(getFriendlyMessage(err, "payments.verifyFunding"));
        })
        .finally(() => {
           queryClient.invalidateQueries({ queryKey: ["payments"] });
           queryClient.invalidateQueries({ queryKey: ["escrow"] });
        // Clean the URL so it doesn't try to re-verify on page refresh
          router.replace(pathname, { scroll: false });
              });
          }
        }, [isSuccessfulRedirect, transactionId, pathname, router, queryClient]);

    useEffect(() => {
      if (isOwner && escrowStatusData && currentStep === "setup_start") {
        // Backend EscrowStatus: PENDING_FUNDING | FUNDED | LOCKED | COMPLETED
        if (escrowStatusData.status === "PENDING_FUNDING") {
          setCurrentStep("escrow_funding");
        }
      }
    }, [isOwner, escrowStatusData, currentStep]);
  

  const [escrowTerms, setEscrowTerms] = useState<any>({});
      const [escrowMilestones, setEscrowMilestones] = useState<MilestoneData[]>([
        { 
          id: 1, 
          colorBg: 'bg-primary-green/15', 
          colorText: 'text-primary-green', 
          name: 'Phase 1 Delivery', 
          amount: '', 
          condition: '', 
          assignedTo: '',
          dueDate: null
        }
      ]);

      // Calculate allocations once for all steps
      const computedAllocations = useMemo(() => {
        if (!activeProject?.collaborators) return { list: [], totalAllocated: 0, unallocated: projectBudget };

        const ownerId = activeProject.owner?.id || (activeProject as any).ownerId;

        const eligibleCollaborators = activeProject.collaborators.filter(c => {
          const cUserId = c.user?.id || c.userId;
          return cUserId !== ownerId && c.role !== "OWNER";
            });
            
      const totals = new Map<string, number>();
      const counts = new Map<string, number>();
        let allocated = 0;
            
        escrowMilestones.forEach(m => {
      const amt = toNum(m.amount);
        if (m.assignedTo) {
          allocated += amt;
          totals.set(m.assignedTo, (totals.get(m.assignedTo) || 0) + amt);
          counts.set(m.assignedTo, (counts.get(m.assignedTo) || 0) + 1);
          }
        });
      
      const list = eligibleCollaborators.map((c, index) => {
        const amount = totals.get(c.userId) || 0;
        const share = projectBudget > 0 ? Math.min(100, (amount / projectBudget) * 100) : 0;
        const colorStyle = COLOR_MAP[index % COLOR_MAP.length];
        return {
          id: c.userId,
          name: c.user?.displayName || c.user?.legalName || c.user?.email?.split('@')[0] || "Unknown User",
          role: c.role || "Collaborator",
          amount,
          milestoneCount: counts.get(c.userId) || 0,
          share: `${share.toFixed(1)}%`,
          colorClass: colorStyle.bg,
          textClass: colorStyle.text
        };
      }).sort((a, b) => b.amount - a.amount);
      
        return {
              list,
              totalAllocated: allocated,
              unallocated: Math.max(0, projectBudget - allocated)
            };
          }, [escrowMilestones, activeProject, projectBudget]);

      // Load the saved escrow back into the editor so editing terms doesn't start from a blank form
      const prefillFromEscrow = () => {
        const saved: any[] = Array.isArray(escrowFull?.milestones) ? escrowFull.milestones : [];
        if (saved.length === 0) return;
        setEscrowMilestones(
          saved.map((m: any, i: number) => ({
            id: i + 1,
            colorBg: i === 0 ? "bg-primary-green/15" : "bg-white/10",
            colorText: i === 0 ? "text-primary-green" : "text-white",
            name: m.title || `Milestone ${i + 1}`,
            amount: String(toNum(m.amount) || ""),
            condition: m.description || "",
            assignedTo: m.collaborators?.[0]?.userId ?? m.collaborators?.[0]?.user?.id ?? "",
            dueDate: m.dueDate ? new Date(m.dueDate) : null,
          }))
        );
        setEscrowTerms((t: any) => ({
          ...t,
          reviewPeriodDays: String(escrowFull?.reviewPeriodDays || t.reviewPeriodDays || "7"),
          fundingDeadline: escrowFull?.fundingDeadline ? new Date(escrowFull.fundingDeadline) : t.fundingDeadline,
        }));
      };

      const editTerms = () => {
        prefillFromEscrow();
        setCurrentStep("escrow_terms");
      };

      // --- SMART ROUTING FOR OWNER ---
      // No escrow yet -> start the setup; waiting for funding -> pick up at the approvals/funding step.
      // (Funded/locked escrows can't be edited, so the overview button isn't shown for them.)
      const handleStartEscrowFlow = () => {
        if (escrowStatusData?.status === "PENDING_FUNDING") {
          setCurrentStep("escrow_funding");
        } else {
          setCurrentStep("setup_start");
        }
      };

      // After topping up the wallet, go back to where the owner was
      const continueAfterWallet = () =>
        setCurrentStep(escrowStatusData?.status === "PENDING_FUNDING" ? "escrow_funding" : "fund_escrow");

  // --- Collaborator Review And Approval ---
  const isSetupFlow = !["overview", "transactions"].includes(currentStep);
  const isEscrowFlow = currentStep.startsWith("escrow_");  
      
        // Intercept collaborators
        let forceOverview = false;
        if (!isOwner && activeProject) {
          // If the escrow hasn't even been configured by the owner yet (the status endpoint 404s -> no data)
          if (!escrowStatusData) {
            return (
              <div className="w-full h-full flex items-center justify-center p-4">
                <div className="bg-black/15 border border-white/5 rounded-[30px] p-8 flex flex-col items-center max-w-md text-center backdrop-blur-md">
                   <h3 className="font-raleway font-bold text-[18px] text-white mb-2">Awaiting Owner Configuration</h3>
                   <p className="font-raleway font-normal text-[14px] text-text-muted">
                     The project owner is currently setting up the payment terms and milestones. You will be able to review and approve them here once they are ready.
                   </p>
                </div>
              </div>
            );
          }

          // GET /escrow/status returns allocations as { user: {id,...}, approvalStatus, ... } (no top-level userId),
          // while GET /escrow returns { userId, ... }. Accept both.
          const myAllocation = escrowStatusData.allocations?.find(
            (a: any) => (a.user?.id ?? a.userId) === user?.id
          );

          // Approval only matters while the escrow is waiting to be funded, and only for people being paid.
          // Anyone else (not assigned a milestone, or the escrow is already running) just sees the read-only overview.
          const needsMyApproval =
            escrowStatusData.status === "PENDING_FUNDING" &&
            !!myAllocation &&
            myAllocation.approvalStatus !== "APPROVED";

          if (needsMyApproval) {
            return (
              <div className="w-full h-full flex items-center justify-center p-6">
                 {/* The approval mutation refreshes the escrow queries, so this swaps to the overview on its own */}
                 <CollaboratorEscrowReview />
              </div>
            );
          }

          // Never show a collaborator the owner's setup screens
          forceOverview = isSetupFlow;
        }
        const step: PaymentFlowStep = forceOverview ? "overview" : currentStep;

  // Centralized Navigation Logic
    const handleBack = () => {
      switch (currentStep) {
        case "fund_wallet": setCurrentStep("setup_start"); break;
        case "fund_wallet_success": setCurrentStep("fund_wallet"); break;
        case "fund_escrow": setCurrentStep("setup_start"); break;
        case "escrow_terms": setCurrentStep("fund_escrow"); break;
        case "escrow_milestones": setCurrentStep("escrow_terms"); break;
        case "escrow_allocations": setCurrentStep("escrow_milestones"); break;
        case "escrow_review": setCurrentStep("escrow_allocations"); break;
        case "escrow_approvals": setCurrentStep("escrow_review"); break;
        case "escrow_funding": setCurrentStep("escrow_review"); break;
        default: break;
      }
    };

    const renderStepContent = () => {
      switch (step) {
          //Initial Steps
          case "setup_start":
          return <PaymentSetup
            onContinueToWallet={() => setCurrentStep("fund_wallet")} 
            onContinueToEscrowConfig={() => setCurrentStep("fund_escrow")} />;

          //Fund Wallet Steps
          case "fund_wallet":
            return <FundWalletSetup onContinue={() => setCurrentStep("fund_wallet_success")} />;
          case "fund_wallet_success":
          return <FundWalletSuccess
            onBackToPayments={() => setCurrentStep("overview")}
            onContinueToEscrowConfig={continueAfterWallet} />;

          //Fund Escrow Steps
          case "fund_escrow":
            return <FundEscrowSetup onContinueToTerms={() => setCurrentStep("escrow_terms")} />;
          
          // Escrow Configuration Steps
          case "escrow_terms":
          return (
            <EscrowTermsSetup
              terms={escrowTerms}
              onUpdateTerms={setEscrowTerms}
              onContinueToMilestones={() => setCurrentStep("escrow_milestones")} />
            );
          case "escrow_milestones":
          return (
            <EscrowMilestonesSetup
              milestones={escrowMilestones}
              onUpdateMilestones={setEscrowMilestones}
              onBack={handleBack} onContinueToAllocations={() => setCurrentStep("escrow_allocations")} />
            );
          case "escrow_allocations":
          return (
            <EscrowAllocationSetup
              allocations={computedAllocations} 
              totalBudget={projectBudget}
              onBack={handleBack} onContinueToReview={() => setCurrentStep("escrow_review")} />
            );
          case "escrow_review":
          return (
            <EscrowReviewSetup
              terms={escrowTerms}
              milestones={escrowMilestones}
              allocations={computedAllocations.list}
              onBack={handleBack} onContinueToApprovals={() => setCurrentStep("escrow_funding")} />
            );
          case "escrow_funding":
          return <EscrowFundingSetup
            onBack={handleBack}
            onActivateEscrow={() => setCurrentStep("overview")}
            onReconfigure={editTerms}
            onFundWallet={() => setCurrentStep("fund_wallet")}
          />;
    
          // Overview 
          case "overview":
            return <PaymentOverview onFundEscrow={handleStartEscrowFlow} onConfigureTerms={editTerms} onViewTransactions={() => setCurrentStep("transactions")} />;
          case "transactions":
            return <TransactionsView onBack={() => setCurrentStep("overview")} />;
          default:
            return <PaymentSetup
              onContinueToWallet={() => setCurrentStep("fund_wallet")} />;
        }
  };

    const stepContent = (
      <ErrorBoundary
        key={step}
        onBack={step === "overview" ? undefined : () => setCurrentStep("overview")}
        backLabel="Back to payments overview"
      >
        {verifyError && step === "fund_wallet_success" && (
          <div className="mb-4 w-full bg-accent-yellow/10 border border-accent-yellow/30 rounded-[20px] p-4">
            <span className="font-raleway font-medium text-[13px] text-white/80">
              {verifyError} If you were charged, your balance will update shortly; check Transactions before trying again.
            </span>
          </div>
        )}
        {renderStepContent()}
      </ErrorBoundary>
    );
    
      // Show lop-level Back button in layout only for initial funding steps
  const showTopBack = isSetupFlow && !isEscrowFlow && step !== "setup_start" && !step.includes("success");

  

      return (
          <div className="w-full h-full flex items-center justify-center">
            {isSetupFlow && !forceOverview ? (
              <PaymentFlowLayout 
                currentStep={step}
                onBack={showTopBack ? handleBack : undefined}
              >
                {stepContent}
              </PaymentFlowLayout>
            ) : (
              stepContent
            )}
          </div>
        );
}

// Wrap in Suspense to safely access URL search params
export default function PaymentsPage() {
  return (
    <Suspense fallback={<div className="w-full h-full flex items-center justify-center text-white/50">Loading Payment Details...</div>}>
      <PaymentsWizard />
    </Suspense>
  );
}