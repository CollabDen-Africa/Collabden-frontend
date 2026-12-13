"use client";
import { useState, useEffect } from "react";
import { 
  FiAlertTriangle, 
  FiCreditCard, 
  FiBriefcase, 
  FiSmartphone, 
  FiShield, 
  FiLock, 
  FiCheckCircle, 
  FiClock,
  FiAlertCircle
} from "react-icons/fi";
import { IoWalletOutline } from "react-icons/io5";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import InfoTooltip from "@/components/ui/InfoTooltip";
import { useWorkspace } from "@/context/WorkspaceContext";
import { usePayment } from "@/hooks/payment/usePayment";
import { useEscrow } from "@/hooks/escrow/useEscrow";
import { getFriendlyMessage } from "@/lib/error-messages";
import { formatMoney, toNum } from "@/lib/format-money";

interface FundWalletSetupProps {
  onContinue?: () => void;
}

export default function FundWalletSetup({ onContinue }: FundWalletSetupProps) {
  const { activeProject } = useWorkspace();
  const projectId = activeProject?.id || "";

  const { useWallet, useInitializeFunding } = usePayment();
  const { data: walletData } = useWallet();
  const fundingMutation = useInitializeFunding();

  const { useProjectEscrow } = useEscrow();
  const { data: escrowData } = useProjectEscrow(projectId);
  
  const [paymentMethod, setPaymentMethod] = useState<"card" | "bank" | "ussd">("card");
  const [error, setError] = useState<string | null>(null);
  const [fundingAmount, setFundingAmount] = useState<string>("");
  
    const currentBalance = toNum(walletData?.balance);
    const currencySymbol = walletData?.currency === "USD" ? "$" : "₦";
    const requiredTotal = activeProject?.budget ? toNum(activeProject.budget) : toNum(escrowData?.totalAmount);
    
    const deficit = requiredTotal > currentBalance ? requiredTotal - currentBalance : 0;
    
    // Initialize the recommended amount once data is loaded
    useEffect(() => {
      if (deficit > 0 && !fundingAmount) {
        setFundingAmount(deficit.toString());
      }
    }, [deficit, fundingAmount]);
  
    const numFundingAmount = toNum(fundingAmount);
    const newBalance = currentBalance + numFundingAmount;
    const formatCurrency = (amount: number | string) => formatMoney(amount, currencySymbol);

    // digits and one decimal point only
    const cleanAmount = (raw: string) => {
      const v = raw.replace(/[^\d.]/g, "");
      const [whole, ...rest] = v.split(".");
      return rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
    };
  
    const handleFundWallet = async () => {
      if (numFundingAmount <= 0) return;
      setError(null);
      try {
        const payloadMethod = paymentMethod === "card" ? "card" : paymentMethod === "ussd" ? "ussd" : "banktransfer";

        const explicitRedirect = typeof window !== "undefined"
            ? window.location.href.split('?')[0] 
            : "";
        
        const res = await fundingMutation.mutateAsync({ 
          amount: numFundingAmount, 
          paymentMethod: payloadMethod,
          redirectUrl: explicitRedirect 
        });
        
        // If the backend returns a Flutterwave link, redirect the user. 
        // Otherwise, proceed to the success screen.
        if (res?.paymentLink) {
          window.location.href = res.paymentLink;
        } else {
          onContinue?.();
        }
      } catch (error) {
        setError(getFriendlyMessage(error, "payments.fundWallet"));
      }
    };
  

  // Summary Box for mobile/desktop placement
  const PaymentSummaryBox = () => (
    <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 flex flex-col backdrop-blur-md w-full">
      <span className="font-raleway font-bold text-[10px] text-text-muted uppercase tracking-[1px] mb-4.5">Payment Summary</span>
      
      <div className="flex flex-col">
        <div className="flex justify-between items-center py-3.5 border-b border-white/5">
          <span className="font-raleway font-normal text-[13px] text-text-muted">Current Balance</span>
          <span className="font-raleway font-bold text-[14px] md:text-[15px] text-white">{formatCurrency(currentBalance)}</span>
        </div>
        <div className="flex justify-between items-center py-3.5 border-b border-white/5">
          <span className="font-raleway font-normal text-[13px] text-white/60">Adding</span>
          <span className="font-raleway font-bold text-[14px] md:text-[15px] text-white">{formatCurrency(numFundingAmount)}</span>
        </div>
        <div className="flex justify-between items-center py-3.5">
          <span className="font-raleway font-normal text-[13px] text-text-muted">New Balance</span>
          <span className="font-raleway font-bold text-[14px] md:text-[15px] text-primary-green">{formatCurrency(newBalance)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full flex flex-col gap-6">
        
        {/* Main Content (Standard Flow) */}
        <div className="flex flex-col lg:flex-row gap-6 lg:gap-10 items-start w-full">
          
          {/* LEFT COLUMN: Main Form */}
          <div className="flex-1 flex flex-col gap-6 w-full">
            
            {/* Wallet Status Box */}
            <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 md:p-7 flex flex-col backdrop-blur-md">
              <div className="flex justify-between items-center w-full mb-6">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-[14px] bg-primary-blue/10 border border-primary-blue/20 flex items-center justify-center">
                    <IoWalletOutline className="text-secondary-blue" size={18} />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-raleway font-normal text-[10px] text-text-muted uppercase tracking-[1px]">CollabDen Wallet</span>
                    <span className="font-raleway font-black text-[16px] md:text-[18px] text-white break-all">{formatCurrency(currentBalance)}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="font-raleway font-normal text-[10px] text-text-muted uppercase tracking-[1px]">Required</span>
                  <span className="font-raleway font-black text-[16px] md:text-[18px] text-accent-yellow">{formatCurrency(requiredTotal)}</span>
                </div>
              </div>
              
              {/* Warning Banner */}
              {deficit > 0 && (
                <div className="w-full bg-accent-yellow/10 border border-accent-yellow/20 rounded-full py-3 px-4 flex items-center gap-2.5">
                  <FiAlertTriangle className="text-accent-yellow shrink-0" size={16} />
                  <span className="font-raleway font-normal text-[12px] md:text-[13px] text-accent-yellow">
                    You need an additional {formatCurrency(deficit)} to fund this project.
                  </span>
                </div>
              )}
            </div>

            {/* Amount to Add Box */}
            <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 md:p-7 flex flex-col gap-5 backdrop-blur-md">
              <span className="font-raleway font-bold text-[10px] text-text-muted uppercase tracking-[1px]">Amount to Add</span>
              
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-raleway font-bold text-[11px] text-text-muted uppercase tracking-[0.5px]">Funding Amount</span>
                  <InfoTooltip text="Funding amount includes the base project budget plus a 1.5% escrow processing fee." />
                </div>
                
                <Input 
                  variant="glass" 
                  value={fundingAmount}
                  inputMode="decimal"
                  onChange={(e) => { setFundingAmount(cleanAmount(e.target.value)); setError(null); }}
                  className="pl-9 font-bold text-[16px]"
                >
                   <span className="absolute left-4 top-1/2 -translate-y-1/2 font-raleway font-semibold text-[16px] text-text-muted">
                     {currencySymbol}
                   </span>
                </Input>
                <span className="font-raleway font-normal text-[12px] md:text-[13px] text-text-muted/80">
                  {deficit > 0 ? `Recommended: ${formatCurrency(deficit)} (escrow + 1.5% fee) to cover the project budget` : "Your wallet already covers the project budget."}
                </span>
              </div>
            </div>

            {/* Payment Method Box */}
            <div className="bg-black/15 border border-white/5 rounded-4xl p-6 md:p-7 flex flex-col gap-4.5 backdrop-blur-md relative z-50">
              <span className="font-raleway font-bold text-[10px] text-text-muted uppercase tracking-[1px]">Payment Method</span>
              
              {/* Method Toggles */}
              <div className="flex flex-col gap-3">
                
                {/* Debit Card Option */}
                <div 
                  onClick={() => setPaymentMethod("card")}
                  className={`w-full flex items-center justify-between p-3.5 md:p-4.5 rounded-2xl cursor-pointer transition-all border ${
                    paymentMethod === "card" ? "bg-primary-blue/10 border-primary-blue/35 shadow-[0_0_0_1px_rgba(32,79,153,0.2)]" : "bg-black/15 border-white/10 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-3.5 md:gap-4.5">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-[14px] bg-white/5 flex items-center justify-center">
                      <FiCreditCard className={paymentMethod === "card" ? "text-secondary-blue" : "text-text-muted"} size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className={`font-raleway font-bold text-[14px] md:text-[15px] ${paymentMethod === "card" ? "text-white" : "text-white/60"}`}>Debit Card</span>
                      <span className="font-raleway font-semibold text-[12px] md:text-[13px] text-text-muted/80">Visa / Mastercard / Verve</span>
                    </div>
                  </div>
                  <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center ${paymentMethod === "card" ? "border-primary-blue bg-primary-blue" : "border-white/15"}`}>
                    {paymentMethod === "card" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </div>

                {/* Bank Transfer Option */}
                <div 
                  onClick={() => setPaymentMethod("bank")}
                  className={`w-full flex items-center justify-between p-3.5 md:p-4.5 rounded-[18px] cursor-pointer transition-all border ${
                    paymentMethod === "bank" ? "bg-primary-blue/10 border-primary-blue/35 shadow-[0_0_0_1px_rgba(32,79,153,0.2)]" : "bg-black/15 border-white/10 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-3.5 md:gap-4.5">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-2xl bg-white/5 flex items-center justify-center">
                      <FiBriefcase className={paymentMethod === "bank" ? "text-secondary-blue" : "text-text-muted"} size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className={`font-raleway font-bold text-[14px] md:text-[15px] ${paymentMethod === "bank" ? "text-white" : "text-text-muted"}`}>Bank Transfer</span>
                      <span className="font-raleway font-semibold text-[12px] md:text-[13px] text-text-muted/80">Transfer from any Nigerian bank</span>
                    </div>
                  </div>
                  <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center ${paymentMethod === "bank" ? "border-primary-blue bg-primary-blue" : "border-white/15"}`}>
                    {paymentMethod === "bank" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </div>

                {/* USSD Option */}
                <div 
                  onClick={() => setPaymentMethod("ussd")}
                  className={`w-full flex items-center justify-between p-3.5 md:p-4.5 rounded-[18px] cursor-pointer transition-all border ${
                    paymentMethod === "ussd" ? "bg-primary-blue/10 border-primary-blue/35 shadow-[0_0_0_1px_rgba(32,79,153,0.2)]" : "bg-black/15 border-white/10 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-center gap-3.5 md:gap-4.5">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-2xl bg-white/5 flex items-center justify-center">
                      <FiSmartphone className={paymentMethod === "ussd" ? "text-secondary-blue" : "text-text-muted"} size={18} />
                    </div>
                    <div className="flex flex-col">
                      <span className={`font-raleway font-bold text-[14px] md:text-[15px] ${paymentMethod === "ussd" ? "text-white" : "text-white/60"}`}>USSD</span>
                      <span className="font-raleway font-semibold text-[12px] md:text-[13px] text-text-muted">Pay with your phone</span>
                    </div>
                  </div>
                  <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center ${paymentMethod === "ussd" ? "border-primary-blue bg-primary-blue" : "border-white/15"}`}>
                    {paymentMethod === "ussd" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </div>

                <p className="font-raleway text-[12px] text-text-muted/80 px-1">
                  You&apos;ll enter your card, bank or USSD details on Flutterwave&apos;s secure payment page. We never see or store them.
                </p>

              </div>
            </div>

            {/* Mobile only: Summary Box */}
            <div className="flex lg:hidden w-full mt-2 mb-2">
              <PaymentSummaryBox />
            </div>

            {error && (
              <div className="w-full bg-red-500/10 border border-red-500/30 rounded-[20px] p-4 flex items-start gap-3">
                <FiAlertCircle className="text-red-400 shrink-0 mt-0.5" size={18} />
                <span className="font-raleway font-medium text-[13px] text-red-200">{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <Button 
              variant="primary" 
              onClick={handleFundWallet}
              disabled={fundingMutation.isPending || numFundingAmount <= 0}
              className="w-full rounded-[18px] py-4 md:py-4.5 flex items-center justify-center gap-3 shadow-btn-primary disabled:opacity-50"
            >
              <FiCheckCircle size={18} className="text-white" />
              <span className="font-raleway font-black text-[15px] text-white"> {fundingMutation.isPending ? "Processing..." : `Continue to Payment ${formatCurrency(numFundingAmount)}`}
              </span>
            </Button>

          </div>

          {/* RIGHT COLUMN: Summary Sidebar */}
          <div className="w-full lg:w-77.5 flex flex-col gap-4.5 lg:sticky lg:top-10 shrink-0">
            
            {/* DESKTOP ONLY: Summary Box */}
            <div className="hidden lg:flex w-full">
              <PaymentSummaryBox />
            </div>

            {/* Trust & Security */}
            <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 flex flex-col gap-3.5 backdrop-blur-md">
              <span className="font-raleway font-bold text-[10px] text-text-muted uppercase tracking-[1px] mb-1">Trust & Security</span>
              
              <div className="flex items-center gap-3">
                <FiShield className="text-primary-green" size={16} />
                <span className="font-raleway font-normal text-[13px] text-text-muted/90">Powered by Flutterwave</span>
              </div>
              <div className="flex items-center gap-3">
                <FiLock className="text-primary-green" size={16} />
                <span className="font-raleway font-normal text-[13px] text-text-muted/90">Encrypted checkout</span>
              </div>
              <div className="flex items-center gap-3">
                <FiCheckCircle className="text-primary-green" size={16} />
                <span className="font-raleway font-normal text-[13px] text-text-muted/90">PCI-DSS compliant</span>
              </div>
            </div>

            {/* Est. Processing Time */}
            <div className="bg-black/15 border border-white/5 rounded-[30px] p-6 flex flex-col backdrop-blur-md">
              <span className="font-raleway font-bold text-[10px] text-text-muted uppercase tracking-[1px] mb-3">Est. Processing Time</span>
              
              <div className="flex items-center gap-2.5 mb-2">
                <FiClock className="text-primary-green" size={18} />
                <span className="font-raleway font-bold text-[14px] md:text-[15px] text-white">Instant</span>
              </div>
              <p className="font-raleway font-normal text-[12px] text-text-muted/90 leading-4.25">
                Card payments reflect immediately. Bank transfers might take a few minutes.
              </p>
            </div>

          </div>

        </div>
    </div>
  );
}