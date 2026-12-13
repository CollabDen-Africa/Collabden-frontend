"use client";
import { FiTrendingUp, FiCreditCard, FiFileText } from "react-icons/fi";
import { toNum } from "@/lib/format-money";
import Button from "@/components/ui/Button";
import BudgetSummary from "./BudgetSummary";
import PayoutProgress from "./PayoutProgress";
import SessionMilestones from "./SessionMilestones";
import CrewAllocations from "./CrewAllocations";
import MilestoneReviewPanel from "./MilestoneReviewPanel";
import FundingDeadlineNotice from "./FundingDeadlineNotice";
import type { WorkspaceFileRef } from "@/types/dispute.types";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { usePayment } from "@/hooks/payment/usePayment";
import { useEscrow } from "@/hooks/escrow/useEscrow";
import { useRoyalties } from "@/hooks/escrow/useRoyalties";


interface PaymentOverviewProps {
  onFundEscrow?: () => void;
  onConfigureTerms?: () => void;
  onViewTransactions?: () => void;
}

export default function PaymentOverview({ 
  onFundEscrow, 
  onConfigureTerms,
  onViewTransactions
}: PaymentOverviewProps) {

  const { activeProject, projectDetails } = useWorkspace();
  const projectId = activeProject?.id || "";
  // Project detail carries the workspace files (with fresh signed URLs)
  const workspaceFiles = ((projectDetails as any)?.files ?? (activeProject as any)?.files ?? []) as WorkspaceFileRef[];
  const { user } = useAuth();
  const isOwner = Boolean(user?.id && (activeProject?.owner?.id === user.id || activeProject?.ownerId === user.id));
  
  const { useWallet } = usePayment();
  const { data: walletData } = useWallet();
  
  const { useProjectEscrow } = useEscrow();
  const { data: escrowData } = useProjectEscrow(projectId);

  const { useProjectRoyalties } = useRoyalties();
  const { data: royaltyData } = useProjectRoyalties(projectId);
  
  const currencySymbol = walletData?.currency === "USD" ? "$" : "₦";
  const walletBalance = toNum(walletData?.balance);

    // Prisma Decimals arrive as strings, so everything goes through toNum
    const escrowStatus: string | undefined = escrowData?.status;
    const totalBudget = activeProject?.budget ? toNum(activeProject.budget) : toNum(escrowData?.totalAmount);
    const securedInEscrow = toNum(escrowData?.fundedAmount);
    const paidOut = toNum(escrowData?.releasedAmount);
    const remainingInEscrow = Math.max(0, securedInEscrow - paidOut);
  
    // Calculate Milestone Stats
    const milestones = escrowData?.milestones || [];
    const sessionsReleased = milestones.filter((m: any) => m.status === "PAYMENT_RELEASED").length;
    const awaitingSignoff = milestones.filter((m: any) => m.status === "AWAITING_REVIEW" || m.status === "SUBMITTED").length;
    const inEscrowLock = milestones.filter((m: any) => ["PENDING", "IN_PROGRESS", "DISPUTED"].includes(m.status)).length;
  
    const overviewData = {
      currencySymbol,
      walletBalance,
      totalBudget,
      securedInEscrow,
      paidOut,
      remainingInEscrow,
      projectName: activeProject?.name || "Untitled Project",
      sessionsReleased,
      awaitingSignoff,
      inEscrowLock
    };

  // What the owner can do next depends on where the escrow is:
  //  no escrow / PENDING_FUNDING -> set up or continue the setup flow
  //  FUNDED / LOCKED / COMPLETED  -> terms are frozen, nothing to configure
  const hasEscrow = Boolean(escrowData?.id);
  const isSetupOpen = !hasEscrow || escrowStatus === "PENDING_FUNDING";

  
  return (
    <div className="w-full min-h-screen relative overflow-hidden p-2">
      
      {/* Content Container */}
      <div className="relative z-10 w-full max-w-300 mx-auto flex flex-col">
        
        {/* Page Header Area */}
       <div className="flex flex-col justify-between items-start w-full mb-4 gap-5">
          <p className="font-raleway text-[16px] text-white leading-6">
            Track funding, escrow, milestone releases, and collaborator payouts.
          </p>
          
          <div className="flex flex-wrap w-full xl:w-auto items-center gap-3">
            {isOwner && isSetupOpen && (
              <Button
                variant="primary"
                onClick={onFundEscrow}
                className="py-2.5 px-5"
                icon={hasEscrow ? FiFileText : FiCreditCard}
                iconPosition="left"
              >
                {hasEscrow ? "Continue Escrow Setup" : "Set Up Escrow"}
              </Button>
            )}
            {isOwner && hasEscrow && escrowStatus === "PENDING_FUNDING" && (
              <Button
                variant="ghost"
                onClick={onConfigureTerms}
                className="border border-white/10 hover:bg-white/10 rounded-full py-2.5 px-5"
                icon={FiFileText}
                iconPosition="left"
              >
                Edit Terms
              </Button>
            )}

            <Button 
              variant="ghost"
              onClick={onViewTransactions} 
              className="border border-white/10 hover:bg-white/10 rounded-full py-2.5 px-5"
              icon={FiTrendingUp}
              iconPosition="left"
            >
              Transactions
          </Button>
          </div>
        </div>

        {/* Modular Sections */}
        <FundingDeadlineNotice info={(escrowData as any)?.fundingDeadlineInfo} currencySymbol={currencySymbol} />
        <BudgetSummary data={overviewData} />
        <PayoutProgress data={overviewData} />
        <MilestoneReviewPanel
          projectId={projectId}
          currencySymbol={currencySymbol}
          milestones={milestones}
          activities={escrowData?.activities || []}
          isOwner={isOwner}
          userId={user?.id}
          escrowStatus={escrowData?.status}
          workspaceFiles={workspaceFiles}
        />
        <SessionMilestones currencySymbol={currencySymbol} milestones={milestones} escrowStatus={escrowStatus} />
        <CrewAllocations 
          currencySymbol={currencySymbol} 
          allocations={escrowData?.allocations || []} 
          collaborators={activeProject?.collaborators || []} 
          royaltySplits={royaltyData?.splits || []}
        />

      </div>
    </div>
  );
}