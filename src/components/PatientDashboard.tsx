import React, { useState } from 'react';
import {
  Activity,
  Heart,
  Calendar,
  Clock,
  Pill,
  CreditCard,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  FileText,
  Plus,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  Download,
  AlertTriangle,
  Stethoscope,
  Video,
  Building2,
  Truck,
  QrCode,
  DollarSign,
  Droplet,
  Flame,
  Check,
  Search,
  X,
  Fingerprint,
  ScanFace,
  Wallet,
  AlertCircle,
  ArrowUpRight,
  ShieldAlert,
  Sliders,
  Volume2,
} from 'lucide-react';
import {
  requestHighSecurityClinicalBiometricAccess,
  WebAuthnVerificationData,
  detectDevicePlatform,
} from '../utils/webAuthn';
import {
  PatientRecord,
  CountryConfig,
  DoctorConsultationListing,
  SelfMedicationCatalogItem,
  PaymentSettlementItem,
} from '../types';
import {
  DOCTORS_ROSTER,
  SELF_MEDICATION_CATALOG,
  INITIAL_SETTLEMENT_RECORDS,
} from '../data/patientSettlementData';

interface PatientDashboardProps {
  patient: PatientRecord;
  selectedCountry: CountryConfig;
  onOpenAiNavigator?: () => void;
  onOpenEmergency?: () => void;
  onSelectDoctorRole?: () => void;
  activeToolTrigger?: string | null;
}

type ActiveViewTab = 'all' | 'metrics' | 'appointments' | 'medications' | 'payments';
type PaymentStep = 'select' | 'payment_method' | 'biometric_auth' | 'processing' | 'receipt';

export const PatientDashboard: React.FC<PatientDashboardProps> = ({
  patient,
  selectedCountry,
  onOpenAiNavigator,
  onOpenEmergency,
  onSelectDoctorRole,
  activeToolTrigger,
}) => {
  // Navigation & Sub-views
  const [activeTab, setActiveTab] = useState<ActiveViewTab>('all');
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const handleSpeakText = (text: string, id: string) => {
    if (typeof window === 'undefined') return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      if (speakingId === id) {
        setSpeakingId(null);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.onend = () => setSpeakingId(null);
      utterance.onerror = () => setSpeakingId(null);
      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    }
  };

  // Vitals State & Quick Metric Logger
  const [vitalsData, setVitalsData] = useState({
    systolic: 120,
    diastolic: 80,
    heartRate: 72,
    bloodGlucose: 95, // mg/dL
    spo2: 98,
    temperature: 36.8,
    respiratoryRate: 16,
    dailySteps: 6840,
    dailyWaterLiters: 1.8,
    lastLoggedTime: 'Today at 07:15 AM',
  });
  const [showLogMetricModal, setShowLogMetricModal] = useState(false);
  const [newSystolic, setNewSystolic] = useState('120');
  const [newDiastolic, setNewDiastolic] = useState('80');
  const [newHeartRate, setNewHeartRate] = useState('72');
  const [newGlucose, setNewGlucose] = useState('95');
  const [metricLogSuccessToast, setMetricLogSuccessToast] = useState<string | null>(null);

  // Appointments State
  const [appointments, setAppointments] = useState([
    {
      id: 'APT-0912',
      doctor: 'Dr. Simao Lusimadio',
      specialty: 'Primary Care & Hypertension Review',
      hospital: '!health Virtual Outpost',
      date: 'Tomorrow, Sep 25',
      time: '10:30 AM',
      type: 'telehealth' as const,
      status: 'settled' as 'payment_pending' | 'settled',
      fee: 1500,
      currency: 'KSh',
    },
    {
      id: 'APT-0919',
      doctor: 'Dr. Amina Bello',
      specialty: 'Cardiology Teleconsultation',
      hospital: 'Lagos University Teaching Hospital (LUTH)',
      date: 'Friday, Sep 27',
      time: '02:00 PM',
      type: 'telehealth' as const,
      status: 'payment_pending' as 'payment_pending' | 'settled',
      fee: 3200,
      currency: 'KSh',
    },
  ]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedDoctorForBooking, setSelectedDoctorForBooking] = useState<DoctorConsultationListing | null>(null);

  // Medication Reminders State
  const [dailyMedications, setDailyMedications] = useState([
    {
      id: 'MED-REM-01',
      name: 'Amlodipine Besylate',
      dosage: '5mg',
      timeSlot: '08:00 AM (Morning)',
      instructions: 'Take 1 tablet with a full glass of water',
      taken: true,
      takenAt: '08:12 AM',
      remainingDays: 4,
      needsRefill: true,
    },
    {
      id: 'MED-REM-02',
      name: 'Hydrochlorothiazide',
      dosage: '12.5mg',
      timeSlot: '01:00 PM (Afternoon)',
      instructions: 'Take 1 tablet with lunch meal',
      taken: false,
      takenAt: null,
      remainingDays: 4,
      needsRefill: true,
    },
    {
      id: 'MED-REM-03',
      name: 'Coartem (ACT Regimen)',
      dosage: '20/120mg (2 tabs)',
      timeSlot: '08:00 PM (Evening)',
      instructions: 'Complete 3-day course with milk or food',
      taken: false,
      takenAt: null,
      remainingDays: 2,
      needsRefill: false,
    },
  ]);

  // Payment Settlement Flow State
  const [settlementHistory, setSettlementHistory] = useState<PaymentSettlementItem[]>(() => {
    return INITIAL_SETTLEMENT_RECORDS;
  });
  const [isPaymentFlowOpen, setIsPaymentFlowOpen] = useState(false);
  const [paymentFlowType, setPaymentFlowType] = useState<'doctor_consultation' | 'self_medication'>('doctor_consultation');
  const [paymentStep, setPaymentStep] = useState<PaymentStep>('select');

  // Selected Service/Item for payment
  const [activeDoctorForPayment, setActiveDoctorForPayment] = useState<DoctorConsultationListing | null>(DOCTORS_ROSTER[0] || null);
  const [selectedMedicationsForOrder, setSelectedMedicationsForOrder] = useState<Array<{ item: SelfMedicationCatalogItem; quantity: number }>>([]);
  const [deliveryMethod, setDeliveryMethod] = useState<'courier' | 'pickup'>('courier');
  const [deliveryAddress, setDeliveryAddress] = useState('');

  // Payment credentials
  const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'mtn_momo' | 'airtel_money' | 'orange_money' | 'card' | 'sovereign_wallet'>('mpesa');
  const [phoneNumber, setPhoneNumber] = useState(patient.phone || '+254 712 345 890');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 9812');
  const [cardExpiry, setCardExpiry] = useState('08/28');
  const [cardCvv, setCardCvv] = useState('419');
  const [sovereignWalletBalance, setSovereignWalletBalance] = useState(4800);

  // Digital Wallet Low-Balance Threshold & Notification State
  const [bookingThreshold, setBookingThreshold] = useState<number>(2000);
  const [showTopUpModal, setShowTopUpModal] = useState<boolean>(false);
  const [topUpAmountInput, setTopUpAmountInput] = useState<string>('2000');
  const [topUpRail, setTopUpRail] = useState<'mpesa' | 'mtn_momo' | 'airtel_money' | 'card'>('mpesa');
  const [topUpPhoneNumber, setTopUpPhoneNumber] = useState<string>(patient.phone || '+254 712 345 890');
  const [isTopUpProcessing, setIsTopUpProcessing] = useState<boolean>(false);
  const [dismissLowBalanceAlert, setDismissLowBalanceAlert] = useState<boolean>(false);

  // Biometric Payment Authorization State
  const [biometricMethod, setBiometricMethod] = useState<'fingerprint' | 'face_id'>('fingerprint');
  const [biometricScanStatus, setBiometricScanStatus] = useState<'idle' | 'scanning' | 'verified' | 'failed'>('idle');
  const [biometricVerificationData, setBiometricVerificationData] = useState<WebAuthnVerificationData | null>(null);
  const [biometricError, setBiometricError] = useState<string | null>(null);

  // Recent Activity Ledger Filter & Search
  const [recentActivityFilter, setRecentActivityFilter] = useState<'all' | 'doctor_consultation' | 'self_medication' | 'pending' | 'complete'>('all');
  const [recentActivitySearch, setRecentActivitySearch] = useState('');

  // Settlement Processing state
  const [settlementProcessingStage, setSettlementProcessingStage] = useState(1);
  const [completedSettlementReceipt, setCompletedSettlementReceipt] = useState<PaymentSettlementItem | null>(null);
  const [viewingPastReceipt, setViewingPastReceipt] = useState<PaymentSettlementItem | null>(null);

  // Filter for Settlement Ledger Table
  const [ledgerCategoryFilter, setLedgerCategoryFilter] = useState<'all' | 'doctor_consultation' | 'self_medication'>('all');
  const [ledgerSearchQuery, setLedgerSearchQuery] = useState('');

  // Derived low balance flag
  const isLowBalance = sovereignWalletBalance < bookingThreshold;

  React.useEffect(() => {
    if (activeToolTrigger === 'tool-wallet') {
      setShowTopUpModal(true);
    } else if (activeToolTrigger === 'tool-biometric-pay') {
      setPaymentFlowType('doctor_consultation');
      setPaymentStep('biometric_auth');
      setIsPaymentFlowOpen(true);
    }
  }, [activeToolTrigger]);

  // Handler to toggle medication taken state
  const handleToggleMedication = (id: string) => {
    setDailyMedications((prev) =>
      prev.map((med) => {
        if (med.id === id) {
          const nextTaken = !med.taken;
          return {
            ...med,
            taken: nextTaken,
            takenAt: nextTaken ? 'Just now' : null,
          };
        }
        return med;
      })
    );
  };

  // Handler to log new vitals
  const handleSaveVitals = (e: React.FormEvent) => {
    e.preventDefault();
    const sys = parseInt(newSystolic, 10) || 120;
    const dia = parseInt(newDiastolic, 10) || 80;
    const hr = parseInt(newHeartRate, 10) || 72;
    const gluc = parseFloat(newGlucose) || 95;

    setVitalsData((prev) => ({
      ...prev,
      systolic: sys,
      diastolic: dia,
      heartRate: hr,
      bloodGlucose: gluc,
      lastLoggedTime: 'Today at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }));

    setShowLogMetricModal(false);
    setMetricLogSuccessToast('Vitals successfully updated and encrypted to health record');
    setTimeout(() => {
      setMetricLogSuccessToast(null);
    }, 3500);
  };

  // Launch Payment Flow for Doctor Consultation
  const handleInitiateDoctorPayment = (doctor: DoctorConsultationListing, appointmentId?: string) => {
    setActiveDoctorForPayment(doctor);
    setPaymentFlowType('doctor_consultation');
    setPaymentStep('select');
    setBiometricScanStatus('idle');
    setBiometricVerificationData(null);
    setBiometricError(null);
    setIsPaymentFlowOpen(true);
  };

  // Authorize Pending Consultation directly with biometrics
  const handleAuthorizePendingConsultation = (settlementItem: PaymentSettlementItem) => {
    const matchedDoc = DOCTORS_ROSTER.find((d) => d.name === settlementItem.beneficiaryName) || DOCTORS_ROSTER[0];
    if (!matchedDoc) return;
    setActiveDoctorForPayment(matchedDoc);
    setPaymentFlowType('doctor_consultation');
    setPaymentMethod(settlementItem.paymentMethod);
    setBiometricScanStatus('idle');
    setBiometricVerificationData(null);
    setBiometricError(null);
    setPaymentStep('biometric_auth');
    setIsPaymentFlowOpen(true);
  };

  // Launch Payment Flow for Self-Medication
  const handleInitiateMedicationPayment = (preselectedItems?: SelfMedicationCatalogItem[]) => {
    if (preselectedItems && preselectedItems.length > 0) {
      setSelectedMedicationsForOrder(
        preselectedItems.map((item) => ({ item, quantity: 1 }))
      );
    }
    setPaymentFlowType('self_medication');
    setPaymentStep('select');
    setBiometricScanStatus('idle');
    setBiometricVerificationData(null);
    setIsPaymentFlowOpen(true);
  };

  // Trigger Biometric Hardware Verification
  const handleTriggerBiometricVerification = async () => {
    setBiometricScanStatus('scanning');
    setBiometricError(null);

    try {
      const result = await requestHighSecurityClinicalBiometricAccess({
        id: patient.id,
        email: `${patient.nationalHealthId.toLowerCase()}@afya-grid.org`,
        fullName: patient.name,
      });

      setBiometricVerificationData(result);
      if (result.success) {
        setBiometricScanStatus('verified');
      } else {
        setBiometricScanStatus('failed');
        setBiometricError(
          result.diagnosticNotes || 'Biometric verification is not yet enabled on the server.'
        );
      }
    } catch (err: any) {
      console.error('[Biometric Authorization Exception]', err);
      setBiometricScanStatus('failed');
      setBiometricError(err?.message || 'Biometric authentication was not completed. Please try again.');
    }
  };

  // Proceed from Payment Method
  const handleProceedFromPaymentMethod = () => {
    if (paymentFlowType === 'doctor_consultation') {
      setBiometricScanStatus('idle');
      setBiometricVerificationData(null);
      setBiometricError(null);
      setPaymentStep('biometric_auth');
    } else {
      handleExecuteSettlement();
    }
  };

  // Top Up Wallet Handler
  const handleExecuteTopUp = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(topUpAmountInput) || 0;
    if (amount <= 0) return;

    setIsTopUpProcessing(true);
    setTimeout(() => {
      setSovereignWalletBalance((prev) => prev + amount);
      setIsTopUpProcessing(false);
      setShowTopUpModal(false);
      setDismissLowBalanceAlert(false);
      setMetricLogSuccessToast(`Successfully credited ${selectedCountry.currencySymbol || 'KSh'} ${amount.toLocaleString()} to Sovereign Health Wallet!`);
      setTimeout(() => {
        setMetricLogSuccessToast(null);
      }, 3500);
    }, 1200);
  };

  // Quick Wallet Balance Simulator for Testing Low Balance Indicator
  const handleSimulateWalletBalance = (testAmount: number) => {
    setSovereignWalletBalance(testAmount);
    setDismissLowBalanceAlert(false);
    setMetricLogSuccessToast(`Wallet balance set to ${selectedCountry.currencySymbol || 'KSh'} ${testAmount.toLocaleString()} (${testAmount < bookingThreshold ? 'Low Balance Triggered' : 'Sufficient Balance'})`);
    setTimeout(() => {
      setMetricLogSuccessToast(null);
    }, 3500);
  };

  // Calculate settlement fees
  const calculateFees = () => {
    if (paymentFlowType === 'doctor_consultation') {
      const serviceFee = activeDoctorForPayment.feeAmount;
      const platformEscrow = 50;
      const facilityOrDispensaryFee = 150;
      const subsidiesApplied = 200; // Subsidized by National Digital Health Fund
      const totalPaid = serviceFee + platformEscrow + facilityOrDispensaryFee - subsidiesApplied;
      return {
        serviceFee,
        platformEscrow,
        facilityOrDispensaryFee,
        subsidiesApplied,
        totalPaid: Math.max(0, totalPaid),
      };
    } else {
      const itemsTotal = selectedMedicationsForOrder.reduce(
        (sum, entry) => sum + entry.item.unitPrice * entry.quantity,
        0
      );
      const platformEscrow = 30;
      const facilityOrDispensaryFee = deliveryMethod === 'courier' ? 180 : 50;
      const subsidiesApplied = 100;
      const totalPaid = itemsTotal + platformEscrow + facilityOrDispensaryFee - subsidiesApplied;
      return {
        serviceFee: itemsTotal,
        platformEscrow,
        facilityOrDispensaryFee,
        subsidiesApplied,
        totalPaid: Math.max(0, totalPaid),
      };
    }
  };

  // Execute Payment Settlement
  const handleExecuteSettlement = (attestationOverride?: WebAuthnVerificationData | null) => {
    setPaymentStep('processing');
    setSettlementProcessingStage(1);

    // Stage 1: Escrow Channel
    setTimeout(() => {
      setSettlementProcessingStage(2);
    }, 900);

    // Stage 2: STK Push / Clearinghouse
    setTimeout(() => {
      setSettlementProcessingStage(3);
    }, 1800);

    // Stage 3: Confirmation & Receipt Generation
    setTimeout(() => {
      const fees = calculateFees();
      const settlementId = `SETTLE-KE-${Math.floor(10000 + Math.random() * 90000)}`;
      const settlementNumber = `PAY-2026-${selectedCountry.code}-${Math.floor(1000 + Math.random() * 9000)}`;
      const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' EAT';
      const date = new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

      const bioData = attestationOverride || biometricVerificationData;
      const biometricMethodLabel = biometricMethod === 'fingerprint' ? 'Touch ID / Fingerprint' : 'Face ID / Facial Recognition';

      const newRecord: PaymentSettlementItem = {
        id: settlementId,
        settlementNumber,
        date,
        timestamp,
        category: paymentFlowType,
        title:
          paymentFlowType === 'doctor_consultation'
            ? `Consultation: ${activeDoctorForPayment.specialty}`
            : `Medication Order: ${selectedMedicationsForOrder.map((m) => m.item.name).join(', ')}`,
        beneficiaryName:
          paymentFlowType === 'doctor_consultation'
            ? activeDoctorForPayment.name
            : selectedMedicationsForOrder[0]?.item.pharmacyName || 'Afya First Community Pharmacy',
        beneficiaryRole:
          paymentFlowType === 'doctor_consultation'
            ? 'Licensed Specialist Clinician'
            : 'Authorized Digital Pharmacy Depot',
        beneficiaryRegistrationId:
          paymentFlowType === 'doctor_consultation'
            ? activeDoctorForPayment.registrationNumber
            : 'PPB-KE-PHARM-22019',
        amount: fees.totalPaid,
        currency: selectedCountry.currencySymbol || 'KSh',
        feeBreakdown: fees,
        paymentMethod,
        paymentAccountReference:
          paymentMethod === 'card'
            ? 'Visa Debit ending in 9812'
            : paymentMethod === 'sovereign_wallet'
            ? 'National Sovereign Health Credit'
            : `${phoneNumber} (${paymentMethod.toUpperCase()})`,
        status: 'complete',
        transactionHash: bioData
          ? `0x${bioData.challengeHex.slice(0, 32)}${Array.from({ length: 8 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`
          : '0x' + Array.from({ length: 40 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
        qrCodeToken: `ESCROW-TOKEN-${settlementNumber}-VERIFIED`,
        notes:
          paymentFlowType === 'doctor_consultation'
            ? `Biometrically authorized by patient via ${biometricMethodLabel} (${bioData?.credentialId || 'AAL3-HARDWARE-ENCLAVE'}). Honorarium locked in African Health Escrow.`
            : 'Dispensing verified and tamper-proof manifest issued for delivery.',
      };

      // If doctor consultation, update any pending appointment
      if (paymentFlowType === 'doctor_consultation') {
        setAppointments((prev) =>
          prev.map((apt) => {
            if (apt.doctor === activeDoctorForPayment.name) {
              return { ...apt, status: 'settled' };
            }
            return apt;
          })
        );
      }

      // If wallet used, deduct balance
      if (paymentMethod === 'sovereign_wallet') {
        setSovereignWalletBalance((prev) => Math.max(0, prev - fees.totalPaid));
      }

      setSettlementHistory((prev) => [newRecord, ...prev]);
      setCompletedSettlementReceipt(newRecord);
      setPaymentStep('receipt');
    }, 2800);
  };

  // Filtered ledger records
  const filteredLedger = settlementHistory.filter((item) => {
    const matchesCategory =
      ledgerCategoryFilter === 'all' ? true : item.category === ledgerCategoryFilter;
    const matchesSearch =
      item.title.toLowerCase().includes(ledgerSearchQuery.toLowerCase()) ||
      item.beneficiaryName.toLowerCase().includes(ledgerSearchQuery.toLowerCase()) ||
      item.settlementNumber.toLowerCase().includes(ledgerSearchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Calculate adherence percentage
  const takenCount = dailyMedications.filter((m) => m.taken).length;
  const adherencePercent = Math.round((takenCount / dailyMedications.length) * 100);

  // -------------------------------------------------------------
  // VIEW: RECEIPT MODAL / FULL SCREEN VIEW
  // -------------------------------------------------------------
  if (viewingPastReceipt || (isPaymentFlowOpen && paymentStep === 'receipt' && completedSettlementReceipt)) {
    const receipt = viewingPastReceipt || completedSettlementReceipt!;
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Top Return Header */}
          <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
            <button
              onClick={() => {
                setViewingPastReceipt(null);
                if (isPaymentFlowOpen) {
                  setIsPaymentFlowOpen(false);
                  setPaymentStep('select');
                }
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Patient Health Dashboard</span>
            </button>
            <span className="text-xs font-mono font-bold text-teal-300">
              {receipt.settlementNumber}
            </span>
          </div>

          {/* Official Digital Settlement Receipt */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200">
            {/* Header Stamp */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-700 uppercase tracking-wider">
                    Settlement Verified & Locked in Escrow
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-['Manrope'] mt-1">
                  Official Healthcare Payment Receipt
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pan-African Health Interoperability & Escrow Clearinghouse
                </p>
              </div>

              <div className="text-left sm:text-right">
                <span className="text-2xl font-black text-slate-900 font-mono">
                  {receipt.currency} {receipt.amount.toLocaleString()}
                </span>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                  {receipt.date} • {receipt.timestamp}
                </p>
              </div>
            </div>

            {/* Beneficiary & Service Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl space-y-1.5 border border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Service Rendered
                </span>
                <p className="font-bold text-slate-900 text-sm">{receipt.title}</p>
                <p className="text-slate-600">Category: {receipt.category === 'doctor_consultation' ? 'Specialist Clinical Telehealth' : 'Verified Self-Medication Dispatch'}</p>
                <p className="text-slate-500">Patient: {patient.name} ({patient.nationalHealthId})</p>
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl space-y-1.5 border border-slate-100">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Beneficiary & Medical Accreditation
                </span>
                <p className="font-bold text-slate-900 text-sm">{receipt.beneficiaryName}</p>
                <p className="text-slate-600">{receipt.beneficiaryRole}</p>
                <p className="text-teal-800 font-mono text-[11px]">Licence: {receipt.beneficiaryRegistrationId}</p>
              </div>
            </div>

            {/* Fee Breakdown Ledger */}
            <div className="p-4 bg-slate-50/70 rounded-2xl space-y-2 border border-slate-100 text-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Itemized Settlement Breakdown
              </span>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-600">Base Professional / Medication Service:</span>
                <span className="font-mono font-medium text-slate-800">
                  {receipt.currency} {receipt.feeBreakdown.serviceFee.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-600">Dispensary / Outpost Facility Fee:</span>
                <span className="font-mono font-medium text-slate-800">
                  {receipt.currency} {receipt.feeBreakdown.facilityOrDispensaryFee.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60">
                <span className="text-slate-600">Platform Sovereign Escrow & Quality Assurance:</span>
                <span className="font-mono font-medium text-slate-800">
                  {receipt.currency} {receipt.feeBreakdown.platformEscrow.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200/60 text-emerald-700">
                <span>National Health Subsidy / Insurance Co-pay:</span>
                <span className="font-mono font-bold">
                  - {receipt.currency} {receipt.feeBreakdown.subsidiesApplied.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between pt-2 text-sm font-bold text-slate-900">
                <span>Total Net Settled:</span>
                <span className="font-mono text-base text-[#00A88F]">
                  {receipt.currency} {receipt.amount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Settlement Cryptographic Proof & QR */}
            <div className="p-4 bg-teal-50/50 rounded-2xl border border-teal-100 flex flex-col sm:flex-row items-center gap-4 text-xs">
              <div className="w-16 h-16 bg-white rounded-xl border border-teal-200 p-2 flex items-center justify-center shrink-0 shadow-xs">
                <QrCode className="w-12 h-12 text-teal-800" />
              </div>
              <div className="space-y-1 text-slate-700 w-full overflow-hidden">
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-teal-600" />
                  <span className="font-bold text-slate-900">Cryptographic Escrow Hash</span>
                </div>
                <p className="font-mono text-[10px] text-teal-900 break-all bg-white/80 p-1.5 rounded border border-teal-200/70">
                  {receipt.transactionHash}
                </p>
                <p className="text-[11px] text-slate-500">
                  Payment Account: {receipt.paymentAccountReference}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              {receipt.category === 'doctor_consultation' ? (
                <button
                  onClick={() => {
                    setViewingPastReceipt(null);
                    setIsPaymentFlowOpen(false);
                    onSelectDoctorRole?.();
                  }}
                  className="w-full sm:flex-1 py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Video className="w-4 h-4" />
                  <span>Join Doctor Telehealth Room</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    setViewingPastReceipt(null);
                    setIsPaymentFlowOpen(false);
                    setMetricLogSuccessToast(
                      `Courier transit dispatch active. Live tracking manifest: TRK-${receipt.settlementNumber}`
                    );
                    setTimeout(() => setMetricLogSuccessToast(null), 5000);
                  }}
                  className="w-full sm:flex-1 py-3 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-md cursor-pointer"
                >
                  <Truck className="w-4 h-4" />
                  <span>Track Courier Medication Delivery</span>
                </button>
              )}

              <button
                onClick={() => {
                  window.print();
                }}
                className="w-full sm:w-auto px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 border border-slate-200 cursor-pointer"
              >
                <Download className="w-4 h-4 text-slate-600" />
                <span>Print Official Receipt</span>
              </button>

              <button
                onClick={() => {
                  setViewingPastReceipt(null);
                  if (isPaymentFlowOpen) {
                    setIsPaymentFlowOpen(false);
                    setPaymentStep('select');
                  }
                }}
                className="w-full sm:w-auto px-5 py-3 bg-[#071A2B] hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW: FULL-SCREEN PAYMENT SETTLEMENT WORKFLOW (Start to Finish)
  // -------------------------------------------------------------
  if (isPaymentFlowOpen) {
    const fees = calculateFees();

    return (
      <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Top Return Header */}
          <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
            <button
              onClick={() => {
                if (paymentStep === 'payment_method') {
                  setPaymentStep('select');
                } else {
                  setIsPaymentFlowOpen(false);
                }
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>{paymentStep === 'payment_method' ? 'Back to Order Setup' : 'Cancel Settlement'}</span>
            </button>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono text-slate-400">Step {paymentStep === 'select' ? '1 of 2' : '2 of 2'}</span>
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Sovereign Escrow Settlement
              </span>
            </div>
          </div>

          {/* MAIN PAYMENT WORKSPACE CONTAINER */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200">
            {/* Category Toggle (Doctor Consultation vs Self-Medication) */}
            {paymentStep === 'select' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#00A88F] uppercase tracking-wider block">
                    Pan-African Healthcare Clearinghouse
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-['Manrope'] mt-0.5">
                    Settlement Service Selection
                  </h2>
                  <p className="text-xs text-slate-500">
                    Direct payment settlement for licensed physicians and genuine community pharmacy products
                  </p>
                </div>

                {/* Service Mode Selector Tabs */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPaymentFlowType('doctor_consultation')}
                    className={`py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      paymentFlowType === 'doctor_consultation'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Stethoscope className="w-4 h-4 text-[#00A88F]" />
                    <span>Pay Doctor Consultation</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentFlowType('self_medication')}
                    className={`py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      paymentFlowType === 'self_medication'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Pill className="w-4 h-4 text-[#00A88F]" />
                    <span>Pay Self-Medication & Refills</span>
                  </button>
                </div>

                {/* SECTION A: DOCTOR SELECTION */}
                {paymentFlowType === 'doctor_consultation' && (
                  <div className="space-y-3 pt-2">
                    <label className="text-xs font-bold text-slate-700 block">
                      Select Healthcare Clinician:
                    </label>
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {DOCTORS_ROSTER.map((doc) => {
                        const isSelected = activeDoctorForPayment.id === doc.id;
                        return (
                          <div
                            key={doc.id}
                            onClick={() => setActiveDoctorForPayment(doc)}
                            className={`p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'bg-teal-50/70 border-[#00A88F] shadow-xs'
                                : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-[#071A2B] text-teal-400 flex items-center justify-center font-bold text-sm shrink-0">
                                {doc.name.split(' ')[1]?.[0] || 'D'}
                              </div>
                              <div>
                                <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                                  {doc.name}
                                </h4>
                                <p className="text-[11px] text-slate-600">{doc.specialty}</p>
                                <span className="text-[10px] text-teal-700 font-mono">
                                  {doc.hospital} • {doc.country}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="font-mono font-black text-slate-900 text-sm block">
                                {doc.currency} {doc.feeAmount.toLocaleString()}
                              </span>
                              <span className="text-[10px] text-slate-500">Honorarium Fee</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SECTION B: SELF-MEDICATION SELECTION */}
                {paymentFlowType === 'self_medication' && (
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700">
                        Select Certified Medications for Dispensary Order:
                      </label>
                      <span className="text-[11px] text-teal-700 font-mono">
                        {selectedMedicationsForOrder.length} items in cart
                      </span>
                    </div>

                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {SELF_MEDICATION_CATALOG.map((item) => {
                        const inCart = selectedMedicationsForOrder.find((m) => m.item.id === item.id);
                        return (
                          <div
                            key={item.id}
                            className={`p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                              inCart
                                ? 'bg-teal-50/70 border-teal-300 shadow-2xs'
                                : 'bg-slate-50/50 border-slate-200'
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <h4 className="font-bold text-slate-900 text-xs">{item.name}</h4>
                                <span className="text-[10px] text-slate-500">({item.form})</span>
                              </div>
                              <p className="text-[11px] text-slate-600">{item.dosage} • {item.packSize}</p>
                              <span className="text-[10px] text-teal-800 font-mono block">
                                {item.pharmacyName}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono font-bold text-slate-900 text-xs">
                                {item.currency} {item.unitPrice}
                              </span>
                              {inCart ? (
                                <div className="flex items-center gap-1 bg-white border border-teal-300 rounded-lg p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (inCart.quantity > 1) {
                                        setSelectedMedicationsForOrder((prev) =>
                                          prev.map((m) =>
                                            m.item.id === item.id ? { ...m, quantity: m.quantity - 1 } : m
                                          )
                                        );
                                      } else {
                                        setSelectedMedicationsForOrder((prev) =>
                                          prev.filter((m) => m.item.id !== item.id)
                                        );
                                      }
                                    }}
                                    className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded text-xs font-bold cursor-pointer"
                                  >
                                    -
                                  </button>
                                  <span className="font-mono text-xs px-1 font-bold">
                                    {inCart.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedMedicationsForOrder((prev) =>
                                        prev.map((m) =>
                                          m.item.id === item.id ? { ...m, quantity: m.quantity + 1 } : m
                                        )
                                      );
                                    }}
                                    className="w-6 h-6 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded text-xs font-bold cursor-pointer"
                                  >
                                    +
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedMedicationsForOrder((prev) => [...prev, { item, quantity: 1 }]);
                                  }}
                                  className="px-2.5 py-1 bg-slate-900 hover:bg-[#00A88F] text-white rounded-lg text-xs font-bold transition cursor-pointer"
                                >
                                  Add
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Delivery Options */}
                    <div className="p-3.5 bg-slate-50 rounded-xl space-y-2 text-xs border border-slate-200">
                      <span className="font-bold text-slate-700 block">Fulfillment Method</span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDeliveryMethod('courier')}
                          className={`p-2 rounded-lg border text-left cursor-pointer transition ${
                            deliveryMethod === 'courier'
                              ? 'bg-white border-[#00A88F] text-slate-900 font-bold shadow-2xs'
                              : 'bg-slate-100/60 border-slate-200 text-slate-600'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5 text-[#00A88F]" />
                            <span>Courier Delivery</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Est. 45 mins</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeliveryMethod('pickup')}
                          className={`p-2 rounded-lg border text-left cursor-pointer transition ${
                            deliveryMethod === 'pickup'
                              ? 'bg-white border-[#00A88F] text-slate-900 font-bold shadow-2xs'
                              : 'bg-slate-100/60 border-slate-200 text-slate-600'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-[#00A88F]" />
                            <span>Pharmacy Pick-up</span>
                          </div>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Zero delivery fee</span>
                        </button>
                      </div>

                      {deliveryMethod === 'courier' && (
                        <div className="pt-1">
                          <label className="text-[11px] text-slate-600 block mb-1">Delivery Address:</label>
                          <input
                            type="text"
                            value={deliveryAddress}
                            onChange={(e) => setDeliveryAddress(e.target.value)}
                            className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-[#00A88F]"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ITEMIZED FEE PREVIEW */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Transparent Clearinghouse Ledger Preview
                  </span>
                  <div className="flex justify-between py-0.5">
                    <span className="text-slate-600">Base Medical / Product Fee:</span>
                    <span className="font-mono text-slate-900">
                      {selectedCountry.currencySymbol || 'KSh'} {fees.serviceFee.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-slate-600">Dispensary & Facility Infrastructure:</span>
                    <span className="font-mono text-slate-900">
                      {selectedCountry.currencySymbol || 'KSh'} {fees.facilityOrDispensaryFee.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-slate-600">Sovereign Healthcare Escrow Protection:</span>
                    <span className="font-mono text-slate-900">
                      {selectedCountry.currencySymbol || 'KSh'} {fees.platformEscrow.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between py-0.5 text-emerald-700">
                    <span>Universal Health Subsidy Deduction:</span>
                    <span className="font-mono font-bold">
                      - {selectedCountry.currencySymbol || 'KSh'} {fees.subsidiesApplied.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm font-bold text-slate-900">
                    <span>Net Settlement Amount:</span>
                    <span className="font-mono text-base text-[#00A88F]">
                      {selectedCountry.currencySymbol || 'KSh'} {fees.totalPaid.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Proceed Button */}
                <button
                  type="button"
                  onClick={() => setPaymentStep('payment_method')}
                  className="w-full py-3.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to Payment Settlement</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* STEP 2: PAYMENT METHOD & ESCROW LOCK */}
            {paymentStep === 'payment_method' && (
              <div className="space-y-5">
                <div>
                  <span className="text-[10px] font-mono font-bold text-[#00A88F] uppercase tracking-wider block">
                    Step 2 of 2: Settlement Channel
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-['Manrope'] mt-0.5">
                    Authorize Escrow Payment
                  </h2>
                  <p className="text-xs text-slate-500">
                    Total settlement payable:{' '}
                    <strong className="text-slate-900 font-mono">
                      {selectedCountry.currencySymbol || 'KSh'} {fees.totalPaid.toLocaleString()}
                    </strong>
                  </p>
                </div>

                {/* Payment Channel Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Select Pan-African Settlement Rails:
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {/* M-Pesa */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('mpesa')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                        paymentMethod === 'mpesa'
                          ? 'bg-emerald-50/70 border-emerald-500 shadow-2xs'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Smartphone className="w-4 h-4 text-emerald-600" />
                        <div>
                          <p className="font-bold text-slate-900">M-Pesa</p>
                          <p className="text-[10px] text-slate-500">Instant STK Push</p>
                        </div>
                      </div>
                      {paymentMethod === 'mpesa' && <Check className="w-4 h-4 text-emerald-600" />}
                    </button>

                    {/* MTN MoMo */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('mtn_momo')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                        paymentMethod === 'mtn_momo'
                          ? 'bg-amber-50/70 border-amber-500 shadow-2xs'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Smartphone className="w-4 h-4 text-amber-600" />
                        <div>
                          <p className="font-bold text-slate-900">MTN MoMo</p>
                          <p className="text-[10px] text-slate-500">USSD Clearinghouse</p>
                        </div>
                      </div>
                      {paymentMethod === 'mtn_momo' && <Check className="w-4 h-4 text-amber-600" />}
                    </button>

                    {/* Airtel Money */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('airtel_money')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                        paymentMethod === 'airtel_money'
                          ? 'bg-rose-50/70 border-rose-500 shadow-2xs'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Smartphone className="w-4 h-4 text-rose-600" />
                        <div>
                          <p className="font-bold text-slate-900">Airtel Money</p>
                          <p className="text-[10px] text-slate-500">Mobile Express</p>
                        </div>
                      </div>
                      {paymentMethod === 'airtel_money' && <Check className="w-4 h-4 text-rose-600" />}
                    </button>

                    {/* Sovereign Health Wallet */}
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('sovereign_wallet')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                        paymentMethod === 'sovereign_wallet'
                          ? 'bg-teal-50/70 border-teal-500 shadow-2xs'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <CreditCard className="w-4 h-4 text-teal-600" />
                        <div>
                          <p className="font-bold text-slate-900">Health Wallet</p>
                          <p className="text-[10px] text-teal-700 font-mono">
                            Bal: {selectedCountry.currencySymbol || 'KSh'} {sovereignWalletBalance.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      {paymentMethod === 'sovereign_wallet' && <Check className="w-4 h-4 text-teal-600" />}
                    </button>
                  </div>
                </div>

                {/* Mobile Money Phone Input OR Card Input */}
                {paymentMethod !== 'card' && paymentMethod !== 'sovereign_wallet' && (
                  <div className="p-4 bg-slate-50 rounded-2xl space-y-2 border border-slate-200 text-xs">
                    <label className="font-bold text-slate-800 block">
                      Mobile Subscriber MSISDN:
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="+254 712 345 890"
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-hidden focus:border-[#00A88F]"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      An encrypted STK Push approval prompt will appear instantly on your device.
                    </p>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="p-4 bg-slate-50 rounded-2xl space-y-3 border border-slate-200 text-xs">
                    <div>
                      <label className="font-bold text-slate-800 block mb-1">Card Number</label>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">Expiry</label>
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-800 block mb-1">CVV</label>
                        <input
                          type="password"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Escrow Terms Notice */}
                <div className="p-3.5 bg-teal-50/50 rounded-xl border border-teal-100 flex items-start gap-2.5 text-xs text-slate-700">
                  <ShieldCheck className="w-4 h-4 text-[#00A88F] shrink-0 mt-0.5" />
                  <p className="text-[11px] leading-relaxed">
                    <strong>100% Escrow Protection:</strong> Funds are locked in the Pan-African Digital Health Escrow vault. Payment is only disbursed to {paymentFlowType === 'doctor_consultation' ? activeDoctorForPayment.name : 'the pharmacy'} upon confirmed completion of your consultation or barcode verification of your sealed medicine parcel.
                  </p>
                </div>

                {/* Authorize Button */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setPaymentStep('select')}
                    className="px-4 py-3 border border-slate-300 rounded-xl text-slate-700 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleProceedFromPaymentMethod}
                    className="flex-1 py-3.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {paymentFlowType === 'doctor_consultation' ? (
                      <>
                        <Fingerprint className="w-4 h-4 text-teal-200" />
                        <span>
                          Proceed to Biometric Check ({selectedCountry.currencySymbol || 'KSh'} {fees.totalPaid.toLocaleString()})
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>
                          Authorize & Settle {selectedCountry.currencySymbol || 'KSh'} {fees.totalPaid.toLocaleString()}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2.5: BIOMETRIC PAYMENT AUTHORIZATION (REQUIRED FOR CONSULTATION FEES) */}
            {paymentStep === 'biometric_auth' && (
              <div className="space-y-5 animate-in fade-in duration-200">
                {/* Header */}
                <div className="text-center space-y-1 pb-2 border-b border-slate-100">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[11px] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#00A88F]" />
                    <span>FIDO2 / WebAuthn Biometric Security Check</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 font-['Manrope']">
                    Biometric Payment Authorization
                  </h2>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Pan-African Health Escrow protocol requires biometric verification before releasing consultation honorarium funds to clinicians.
                  </p>
                </div>

                {/* Consultation Fee Summary */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                      Consultation Recipient
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm">{activeDoctorForPayment.name}</h4>
                    <p className="text-slate-600">{activeDoctorForPayment.specialty}</p>
                    <span className="text-[10px] text-teal-800 font-mono">Licence: {activeDoctorForPayment.registrationNumber}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                      Escrow Amount
                    </span>
                    <span className="font-mono font-black text-base text-[#00A88F]">
                      {selectedCountry.currencySymbol || 'KSh'} {fees.totalPaid.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-mono">Channel: {paymentMethod.toUpperCase()}</span>
                  </div>
                </div>

                {/* Biometric Method Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Select Biometric Sensor Type:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBiometricMethod('fingerprint');
                        setBiometricScanStatus('idle');
                        setBiometricError(null);
                      }}
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                        biometricMethod === 'fingerprint'
                          ? 'bg-[#071A2B] text-white border-[#071A2B] shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <Fingerprint className={`w-4 h-4 ${biometricMethod === 'fingerprint' ? 'text-teal-400' : 'text-[#00A88F]'}`} />
                      <span>Fingerprint / Touch ID</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setBiometricMethod('face_id');
                        setBiometricScanStatus('idle');
                        setBiometricError(null);
                      }}
                      className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                        biometricMethod === 'face_id'
                          ? 'bg-[#071A2B] text-white border-[#071A2B] shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <ScanFace className={`w-4 h-4 ${biometricMethod === 'face_id' ? 'text-teal-400' : 'text-[#00A88F]'}`} />
                      <span>Facial Recognition / Face ID</span>
                    </button>
                  </div>
                </div>

                {/* Interactive Scanner Enclosure */}
                <div className={`p-6 rounded-2xl border text-center space-y-4 transition ${
                  biometricScanStatus === 'verified'
                    ? 'bg-emerald-50/60 border-emerald-300'
                    : biometricScanStatus === 'scanning'
                    ? 'bg-teal-50/50 border-teal-300'
                    : biometricScanStatus === 'failed'
                    ? 'bg-rose-50/60 border-rose-300'
                    : 'bg-slate-50/80 border-slate-200'
                }`}>
                  {/* Scanner Icon with Animation */}
                  <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                    {/* Pulse rings */}
                    <div className={`absolute inset-0 rounded-full border-2 transition ${
                      biometricScanStatus === 'scanning'
                        ? 'border-teal-400 animate-ping opacity-60'
                        : biometricScanStatus === 'verified'
                        ? 'border-emerald-500 scale-105'
                        : 'border-slate-200'
                    }`} />

                    <div className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition ${
                      biometricScanStatus === 'verified'
                        ? 'bg-emerald-600 text-white shadow-emerald-200'
                        : biometricScanStatus === 'scanning'
                        ? 'bg-[#00A88F] text-white shadow-teal-200 animate-pulse'
                        : biometricScanStatus === 'failed'
                        ? 'bg-rose-600 text-white shadow-rose-200'
                        : 'bg-[#071A2B] text-teal-400'
                    }`}>
                      {biometricScanStatus === 'verified' ? (
                        <CheckCircle2 className="w-10 h-10 animate-in zoom-in-75 duration-200" />
                      ) : biometricScanStatus === 'failed' ? (
                        <AlertTriangle className="w-10 h-10" />
                      ) : biometricMethod === 'fingerprint' ? (
                        <Fingerprint className="w-10 h-10" />
                      ) : (
                        <ScanFace className="w-10 h-10" />
                      )}
                    </div>

                    {/* Laser scan line animation while scanning */}
                    {biometricScanStatus === 'scanning' && (
                      <div className="absolute inset-x-2 top-2 h-1 bg-teal-300 rounded-full shadow-[0_0_8px_#2dd4bf] animate-bounce" />
                    )}
                  </div>

                  {/* Status message */}
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-900 text-sm">
                      {biometricScanStatus === 'idle' && (biometricMethod === 'fingerprint' ? 'Place Registered Finger on Sensor' : 'Look Directly at Camera Sensor')}
                      {biometricScanStatus === 'scanning' && 'Scanning Biometric Sensor & Enclave Attestation...'}
                      {biometricScanStatus === 'verified' && 'Biometric Authorization Confirmed!'}
                      {biometricScanStatus === 'failed' && 'Biometric Authorization Incomplete'}
                    </h4>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                      {biometricScanStatus === 'idle' && (
                        `Authenticate as ${patient.name} (${patient.nationalHealthId}) using your device's secure enclave.`
                      )}
                      {biometricScanStatus === 'scanning' && 'Generating cryptographic SHA-256 challenge token for escrow disbursement...'}
                      {biometricScanStatus === 'verified' && (
                        `Authenticated by ${biometricVerificationData?.devicePlatform || detectDevicePlatform()} • AAL3 Hardware Enclave Attested`
                      )}
                      {biometricScanStatus === 'failed' && (biometricError || 'Sensor timeout or permission declined. Please try again.')}
                    </p>
                  </div>

                  {/* Attestation Proof Tag when verified */}
                  {biometricScanStatus === 'verified' && biometricVerificationData && (
                    <div className="p-3 bg-white/90 rounded-xl border border-emerald-200 text-left text-[11px] font-mono space-y-1 text-slate-700 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between text-emerald-800 font-bold">
                        <span>Hardware Token Credential:</span>
                        <span className="text-[10px] bg-emerald-100 px-1.5 py-0.5 rounded">AAL3 Level</span>
                      </div>
                      <p className="truncate text-slate-800 font-bold">{biometricVerificationData.credentialId}</p>
                      <div className="flex justify-between text-[10px] text-slate-500 pt-0.5">
                        <span>Challenge: {biometricVerificationData.challengeHex.slice(0, 16)}...</span>
                        <span>{new Date(biometricVerificationData.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                      </div>
                    </div>
                  )}

                  {/* Sensor Trigger Button */}
                  {biometricScanStatus !== 'verified' && (
                    <button
                      type="button"
                      onClick={handleTriggerBiometricVerification}
                      disabled={biometricScanStatus === 'scanning'}
                      className="w-full py-3 px-4 bg-[#071A2B] hover:bg-slate-800 text-teal-300 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
                    >
                      {biometricMethod === 'fingerprint' ? (
                        <Fingerprint className="w-4 h-4 text-teal-400" />
                      ) : (
                        <ScanFace className="w-4 h-4 text-teal-400" />
                      )}
                      <span>
                        {biometricScanStatus === 'scanning'
                          ? 'Communicating with Secure Enclave...'
                          : biometricMethod === 'fingerprint'
                          ? 'Scan Fingerprint / Touch ID to Authorize'
                          : 'Scan Face / Face ID to Authorize'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Bottom Navigation Buttons */}
                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setPaymentStep('payment_method')}
                    className="px-4 py-3 border border-slate-300 rounded-xl text-slate-700 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
                  >
                    Back to Rails
                  </button>

                  {biometricScanStatus === 'verified' ? (
                    <button
                      type="button"
                      onClick={() => handleExecuteSettlement(biometricVerificationData)}
                      className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer animate-in zoom-in-95 duration-200"
                    >
                      <Lock className="w-4 h-4" />
                      <span>
                        Finalize & Disburse Consultation Fee ({selectedCountry.currencySymbol || 'KSh'} {fees.totalPaid.toLocaleString()})
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleTriggerBiometricVerification}
                      className="flex-1 py-3.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>Authorize with Biometrics</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* STEP 3: PROCESSING CLEARINGHOUSE ANIMATION */}
            {paymentStep === 'processing' && (
              <div className="py-12 px-4 text-center space-y-6">
                <div className="w-16 h-16 rounded-2xl bg-teal-50 text-[#00A88F] flex items-center justify-center mx-auto border border-teal-200 animate-spin">
                  <RefreshCw className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-slate-900 font-['Manrope']">
                    Processing Health Escrow Settlement...
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Communicating directly with national mobile money switch and generating cryptographic escrow contract.
                  </p>
                </div>

                {/* Progress Indicators */}
                <div className="max-w-sm mx-auto space-y-2 text-xs text-left">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      settlementProcessingStage >= 1 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      1
                    </div>
                    <span className={settlementProcessingStage >= 1 ? 'font-bold text-slate-900' : 'text-slate-400'}>
                      Establishing secure escrow channel
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      settlementProcessingStage >= 2 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      2
                    </div>
                    <span className={settlementProcessingStage >= 2 ? 'font-bold text-slate-900' : 'text-slate-400'}>
                      Sending STK Push prompt to {phoneNumber}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      settlementProcessingStage >= 3 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}>
                      3
                    </div>
                    <span className={settlementProcessingStage >= 3 ? 'font-bold text-slate-900' : 'text-slate-400'}>
                      Clearinghouse authorization verified
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // MAIN VIEW: MODERN CARD-BASED PATIENT DASHBOARD
  // -------------------------------------------------------------
  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in duration-200">
      {/* Toast Notification */}
      {metricLogSuccessToast && (
        <div className="fixed top-18 right-4 z-50 bg-emerald-800 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{metricLogSuccessToast}</span>
        </div>
      )}

      {/* CARE WALLET & DIRECT ACTIONS TOOLBAR */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="font-bold text-slate-700">Health Wallet & Quick Dispatch</span>
            <span aria-hidden="true">·</span>
            <span>{selectedCountry.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-teal-700">{patient.nationalHealthId}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#071A2B] font-['Manrope'] mt-1">
            Care Wallet & Real-Time Telemetry
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Manage your sovereign digital wallet balance, authorize clinical copayments, and record vital signs.
          </p>
        </div>

        {/* Action button cluster */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Sovereign Health Wallet Balance with Low-Balance Indicator */}
          <div className={`px-3.5 py-2 rounded-xl border flex items-center gap-2.5 text-xs transition ${
            isLowBalance
              ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-300/60 shadow-xs'
              : 'bg-slate-50 border-slate-200'
          }`}>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              isLowBalance ? 'bg-amber-100 text-amber-700 animate-pulse' : 'bg-teal-50 text-teal-600'
            }`}>
              {isLowBalance ? <AlertTriangle className="w-4 h-4 text-amber-600" /> : <Wallet className="w-4 h-4 text-teal-600" />}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">Health Wallet</span>
                {isLowBalance && (
                  <span className="px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 rounded-sm">
                    Low Balance
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-mono font-bold ${isLowBalance ? 'text-amber-950 font-black' : 'text-slate-900'}`}>
                  {selectedCountry.currencySymbol || 'KSh'} {sovereignWalletBalance.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => setShowTopUpModal(true)}
                  className="text-[11px] text-[#00A88F] hover:text-[#008f7a] font-bold hover:underline cursor-pointer"
                >
                  + Top Up
                </button>
              </div>
            </div>
          </div>

          {/* Quick Pay Doctor or Refill */}
          <button
            type="button"
            onClick={() => {
              setPaymentFlowType('doctor_consultation');
              setPaymentStep('select');
              setIsPaymentFlowOpen(true);
            }}
            className="px-4 py-2.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md transition active:scale-95 cursor-pointer"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Pay Doctor or Refill</span>
          </button>

          {/* Log New Vitals */}
          <button
            type="button"
            onClick={() => setShowLogMetricModal(true)}
            className="px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-teal-300" />
            <span>Log Vitals</span>
          </button>
        </div>
      </div>

      {/* ============================================================= */}
      {/* LOW-BALANCE NOTIFICATION INDICATOR BANNER */}
      {/* ============================================================= */}
      {isLowBalance && !dismissLowBalanceAlert && (
        <div className="bg-gradient-to-r from-amber-50 via-amber-50/90 to-amber-100/40 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 shadow-sm animate-in slide-in-from-top-2 duration-300">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-300">
                <AlertTriangle className="w-5 h-5 text-amber-700 animate-bounce" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-200 text-amber-900 border border-amber-300">
                    Low Wallet Balance Alert
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-amber-950 font-['Manrope']">
                    Digital Wallet Funds Below Service Booking Reserve Threshold
                  </h3>
                </div>
                <p className="text-xs text-amber-900 leading-relaxed max-w-3xl">
                  Your current Health Wallet balance is <strong className="font-mono font-bold text-amber-950">{selectedCountry.currencySymbol || 'KSh'} {sovereignWalletBalance.toLocaleString()}</strong>, which has fallen below the recommended service booking threshold of <strong className="font-mono font-bold text-amber-950">{selectedCountry.currencySymbol || 'KSh'} {bookingThreshold.toLocaleString()}</strong>. Clinician consultations and medication orders require sufficient escrow reserves for instant appointment locking without clearinghouse delays.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-amber-800">
                  <span className="flex items-center gap-1 font-mono font-semibold">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                    Required Booking Reserve: {selectedCountry.currencySymbol || 'KSh'} {bookingThreshold.toLocaleString()}
                  </span>
                  <span className="text-amber-400">•</span>
                  <span className="font-mono text-amber-900 font-semibold">
                    Current Deficit: {selectedCountry.currencySymbol || 'KSh'} {Math.max(0, bookingThreshold - sovereignWalletBalance).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 self-start md:self-center">
              <button
                type="button"
                onClick={() => setShowTopUpModal(true)}
                className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Top Up Wallet Now</span>
              </button>

              <button
                type="button"
                onClick={() => handleSimulateWalletBalance(4800)}
                className="px-3 py-2 bg-white/90 hover:bg-white text-amber-900 border border-amber-300 rounded-xl text-[11px] font-bold transition cursor-pointer"
                title="Restore balance to KSh 4,800 to dismiss warning"
              >
                Reset Balance (KSh 4,800)
              </button>

              <button
                type="button"
                onClick={() => setDismissLowBalanceAlert(true)}
                className="p-2 text-amber-700 hover:text-amber-900 hover:bg-amber-100 rounded-xl transition cursor-pointer"
                title="Dismiss warning"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FILTER TABS (Clean Functional Buttons with active states) */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto text-xs font-medium">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'all'
              ? 'bg-white text-slate-900 font-bold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Patient Dashboard
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('metrics')}
          className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'metrics'
              ? 'bg-white text-slate-900 font-bold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Health Metrics & Vitals
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('appointments')}
          className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'appointments'
              ? 'bg-white text-slate-900 font-bold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Upcoming Appointments
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('medications')}
          className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'medications'
              ? 'bg-white text-slate-900 font-bold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Medication Reminders
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`px-4 py-2 rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'payments'
              ? 'bg-white text-slate-900 font-bold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Payment Settlement Ledger
        </button>
      </div>

      {/* ============================================================= */}
      {/* 1. PERSONAL HEALTH METRICS & VITALS CARD */}
      {/* ============================================================= */}
      {(activeTab === 'all' || activeTab === 'metrics') && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#00A88F]" />
                <h3 className="font-bold text-slate-900 text-base font-['Manrope']">
                  Personal Health Metrics & Physiological Telemetry
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time vitals monitoring · Last synchronised: {vitalsData.lastLoggedTime}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowLogMetricModal(true)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold transition flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#00A88F]" />
              <span>Record New Reading</span>
            </button>
          </div>

          {/* Vitals Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {/* Blood Pressure */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Blood Pressure</span>
                <span className="text-[10px] font-bold text-emerald-700">Normal Range</span>
              </div>
              <p className="text-2xl font-black tracking-tight text-slate-900 font-mono">
                {vitalsData.systolic}/{vitalsData.diastolic}
              </p>
              <p className="text-[11px] text-slate-500">mmHg · Target &lt; 130/80</p>
            </div>

            {/* Resting Heart Rate */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Heart Rate</span>
                <span className="text-[10px] font-bold text-emerald-700">Resting</span>
              </div>
              <p className="text-2xl font-black tracking-tight text-slate-900 font-mono">
                {vitalsData.heartRate} <span className="text-xs font-normal text-slate-500">bpm</span>
              </p>
              <p className="text-[11px] text-slate-500">Regular sinus rhythm</p>
            </div>

            {/* Blood Glucose */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Blood Glucose</span>
                <span className="text-[10px] font-bold text-emerald-700">Fasting</span>
              </div>
              <p className="text-2xl font-black tracking-tight text-slate-900 font-mono">
                {vitalsData.bloodGlucose} <span className="text-xs font-normal text-slate-500">mg/dL</span>
              </p>
              <p className="text-[11px] text-slate-500">Target: 70–110 mg/dL</p>
            </div>

            {/* Blood Oxygen SpO2 */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Oxygen (SpO₂)</span>
                <span className="text-[10px] font-bold text-emerald-700">Optimal</span>
              </div>
              <p className="text-2xl font-black tracking-tight text-slate-900 font-mono">
                {vitalsData.spo2}%
              </p>
              <p className="text-[11px] text-slate-500">Ambient room air</p>
            </div>
          </div>

          {/* Secondary Activity & Hydration Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-bold">Daily Physical Steps</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {vitalsData.dailySteps.toLocaleString()} / 10,000 steps
                  </span>
                </div>
              </div>
              <div className="w-24 bg-slate-200 rounded-full h-2 overflow-hidden shrink-0">
                <div
                  className="bg-[#00A88F] h-2 rounded-full"
                  style={{ width: `${Math.min(100, Math.round((vitalsData.dailySteps / 10000) * 100))}%` }}
                />
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Droplet className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] uppercase text-slate-400 block font-bold">Hydration Target</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {vitalsData.dailyWaterLiters}L / 2.5L Water Intake
                  </span>
                </div>
              </div>
              <div className="w-24 bg-slate-200 rounded-full h-2 overflow-hidden shrink-0">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{ width: `${Math.min(100, Math.round((vitalsData.dailyWaterLiters / 2.5) * 100))}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* 2. UPCOMING APPOINTMENTS & DOCTOR CONSULTATIONS CARD */}
      {/* ============================================================= */}
      {(activeTab === 'all' || activeTab === 'appointments') && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#00A88F]" />
                <h3 className="font-bold text-slate-900 text-base font-['Manrope']">
                  Upcoming Consultations & Clinical Encounters
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Confirmed schedules, specialist telehealth links, and professional fee settlements
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowBookingModal(true)}
              className="px-3.5 py-1.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Book Doctor Consultation</span>
            </button>
          </div>

          {/* Appointments List */}
          <div className="space-y-3">
            {appointments.map((apt) => {
              const doctorProfile = DOCTORS_ROSTER.find((d) => d.name === apt.doctor) || DOCTORS_ROSTER[0];
              const isSettled = apt.status === 'settled';

              return (
                <div
                  key={apt.id}
                  className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#071A2B] text-teal-400 flex items-center justify-center font-bold text-sm shrink-0">
                      {apt.doctor.split(' ')[1]?.[0] || 'D'}
                    </div>

                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-sm">{apt.doctor}</h4>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-[11px] text-teal-800 font-medium">{apt.specialty}</span>
                      </div>
                      <p className="text-slate-600">{apt.hospital}</p>
                      <div className="flex items-center gap-2 text-slate-500 pt-0.5">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span className="font-mono font-medium text-slate-700">{apt.date} at {apt.time}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-teal-700 font-medium">Encrypted Telehealth</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions & Payment Status */}
                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    {isSettled ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-1 rounded-md border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Escrow Settled</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectDoctorRole?.();
                          }}
                          className="px-3 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5" />
                          <span>Join Telehealth</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-amber-800 font-medium bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
                          Fee Due: {apt.currency} {apt.fee.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          disabled={!doctorProfile}
                          onClick={() => {
                            if (doctorProfile) handleInitiateDoctorPayment(doctorProfile, apt.id);
                          }}
                          className="px-3.5 py-2 bg-[#071A2B] hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-teal-300 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-teal-400" />
                          <span>Pay Doctor Fee</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* 3. MEDICATION REMINDERS & ADHERENCE TRACKER CARD */}
      {/* ============================================================= */}
      {(activeTab === 'all' || activeTab === 'medications') && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-[#00A88F]" />
                <h3 className="font-bold text-slate-900 text-base font-['Manrope']">
                  Daily Medication Reminders & Adherence Tracker
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Organized dose schedule · 14-day streak · Current monthly adherence: {adherencePercent}%
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleInitiateMedicationPayment()}
              className="px-3.5 py-1.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer shadow-2xs"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Order Self-Medication Refill</span>
            </button>
          </div>

          {/* Daily Schedule List */}
          <div className="space-y-2.5">
            {dailyMedications.map((med) => {
              return (
                <div
                  key={med.id}
                  className={`p-3.5 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                    med.taken
                      ? 'bg-slate-50/50 border-slate-200/60 opacity-85'
                      : 'bg-white border-slate-200 shadow-2xs'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleMedication(med.id)}
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition cursor-pointer mt-0.5 ${
                        med.taken
                          ? 'bg-emerald-600 text-white'
                          : 'border-2 border-slate-300 hover:border-[#00A88F]'
                      }`}
                      title={med.taken ? 'Mark as Not Taken' : 'Mark as Taken'}
                    >
                      {med.taken && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`font-bold text-sm ${med.taken ? 'text-slate-600 line-through' : 'text-slate-900'}`}>
                          {med.name} {med.dosage}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-[11px] font-mono text-teal-800 font-medium">{med.timeSlot}</span>
                        <button
                          type="button"
                          onClick={() => handleSpeakText(`${med.name} ${med.dosage}. Instructions: ${med.instructions}. Scheduled for ${med.timeSlot}.`, med.id)}
                          className={`p-1 rounded-md transition cursor-pointer ${
                            speakingId === med.id
                              ? 'bg-teal-600 text-white animate-pulse'
                              : 'bg-slate-100 hover:bg-teal-50 text-slate-500 hover:text-[#00A88F]'
                          }`}
                          title="Listen to spoken instructions (Audio Guidance for Low-Literacy Patients)"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-slate-500 mt-0.5">{med.instructions}</p>
                      {med.needsRefill && (
                        <p className="text-amber-800 text-[11px] font-bold mt-1">
                          Only {med.remainingDays} days supply remaining · Refill recommended
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Refill Action Button */}
                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    {med.needsRefill && (
                      <button
                        type="button"
                        onClick={() => {
                          const catalogMatch = SELF_MEDICATION_CATALOG.find((c) =>
                            c.name.toLowerCase().includes(med.name.split(' ')[0].toLowerCase())
                          );
                          handleInitiateMedicationPayment(catalogMatch ? [catalogMatch] : undefined);
                        }}
                        className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-md text-[11px] font-bold transition cursor-pointer"
                      >
                        Pay Refill ({selectedCountry.currencySymbol || 'KSh'} 450)
                      </button>
                    )}

                    <span className="font-mono text-[11px] text-slate-500">
                      {med.taken ? `Taken (${med.takenAt})` : 'Due Today'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* 4. RECENT CONSULTATION PAYMENTS & SELF-MEDICATION PURCHASES */}
      {/* ============================================================= */}
      {(activeTab === 'all' || activeTab === 'payments') && (
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-2xs space-y-5">
          {/* Section Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-[#00A88F] flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-lg font-['Manrope']">
                  Recent Consultation Payments & Self-Medication Purchases
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Scrollable real-time ledger of clinical appointments, pharmacy dispatch orders, and escrow clearinghouse statuses
              </p>
            </div>

            {/* Quick Metrics & New Payment CTA */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-mono font-bold">
                {settlementHistory.length} Total Records
              </span>
              <button
                type="button"
                onClick={() => {
                  setPaymentFlowType('doctor_consultation');
                  setPaymentStep('select');
                  setIsPaymentFlowOpen(true);
                }}
                className="px-3.5 py-1.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Escrow Payment</span>
              </button>
            </div>
          </div>

          {/* Filter Pills & Live Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs">
              <button
                type="button"
                onClick={() => setRecentActivityFilter('all')}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-bold whitespace-nowrap ${
                  recentActivityFilter === 'all'
                    ? 'bg-[#071A2B] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All ({settlementHistory.length})
              </button>
              <button
                type="button"
                onClick={() => setRecentActivityFilter('doctor_consultation')}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1.5 ${
                  recentActivityFilter === 'doctor_consultation'
                    ? 'bg-[#071A2B] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Stethoscope className="w-3 h-3 text-teal-400" />
                <span>Consultations ({settlementHistory.filter((i) => i.category === 'doctor_consultation').length})</span>
              </button>
              <button
                type="button"
                onClick={() => setRecentActivityFilter('self_medication')}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1.5 ${
                  recentActivityFilter === 'self_medication'
                    ? 'bg-[#071A2B] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Pill className="w-3 h-3 text-emerald-400" />
                <span>Self-Medication ({settlementHistory.filter((i) => i.category === 'self_medication').length})</span>
              </button>
              <button
                type="button"
                onClick={() => setRecentActivityFilter('pending')}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1.5 ${
                  recentActivityFilter === 'pending'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                }`}
              >
                <Clock className="w-3 h-3" />
                <span>Pending ({settlementHistory.filter((i) => i.status === 'pending').length})</span>
              </button>
              <button
                type="button"
                onClick={() => setRecentActivityFilter('complete')}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer font-bold whitespace-nowrap flex items-center gap-1.5 ${
                  recentActivityFilter === 'complete'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" />
                <span>Complete ({settlementHistory.filter((i) => i.status === 'complete' || i.status === 'settled' || i.status === 'escrow_cleared').length})</span>
              </button>
            </div>

            {/* Quick Search */}
            <div className="relative min-w-[200px] sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={recentActivitySearch}
                onChange={(e) => setRecentActivitySearch(e.target.value)}
                placeholder="Search payment or provider..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:ring-1 focus:ring-[#00A88F]"
              />
              {recentActivitySearch && (
                <button
                  type="button"
                  onClick={() => setRecentActivitySearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          {/* SCROLLABLE LIST CONTAINER */}
          <div className="max-h-[440px] overflow-y-auto space-y-3 pr-1.5 custom-scrollbar">
            {settlementHistory
              .filter((item) => {
                const matchesSearch =
                  item.title.toLowerCase().includes(recentActivitySearch.toLowerCase()) ||
                  item.beneficiaryName.toLowerCase().includes(recentActivitySearch.toLowerCase()) ||
                  item.settlementNumber.toLowerCase().includes(recentActivitySearch.toLowerCase());

                if (!matchesSearch) return false;

                const isComplete = item.status === 'complete' || item.status === 'settled' || item.status === 'escrow_cleared';
                const isPending = item.status === 'pending';

                if (recentActivityFilter === 'all') return true;
                if (recentActivityFilter === 'doctor_consultation') return item.category === 'doctor_consultation';
                if (recentActivityFilter === 'self_medication') return item.category === 'self_medication';
                if (recentActivityFilter === 'pending') return isPending;
                if (recentActivityFilter === 'complete') return isComplete;
                return true;
              })
              .map((record) => {
                const isComplete = record.status === 'complete' || record.status === 'settled' || record.status === 'escrow_cleared';
                const isConsultation = record.category === 'doctor_consultation';

                return (
                  <div
                    key={record.id}
                    className={`p-4 rounded-2xl border transition hover:shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      !isComplete
                        ? 'bg-amber-50/40 border-amber-200/80 hover:border-amber-300'
                        : 'bg-white border-slate-200 hover:border-teal-200'
                    }`}
                  >
                    {/* Left: Category Icon & Service Description */}
                    <div className="flex items-start gap-3.5">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border shadow-2xs ${
                        isConsultation
                          ? 'bg-teal-50 border-teal-200 text-[#00A88F]'
                          : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                      }`}>
                        {isConsultation ? (
                          <Stethoscope className="w-5 h-5" />
                        ) : (
                          <Pill className="w-5 h-5" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            isConsultation
                              ? 'bg-teal-100/70 text-teal-900 border border-teal-200'
                              : 'bg-emerald-100/70 text-emerald-900 border border-emerald-200'
                          }`}>
                            {isConsultation ? 'Doctor Consultation' : 'Self-Medication Purchase'}
                          </span>
                          <span className="font-mono text-xs font-bold text-slate-500">
                            {record.settlementNumber}
                          </span>
                        </div>

                        <h4 className="font-bold text-slate-900 text-sm">
                          {record.title}
                        </h4>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                          <span className="font-medium text-slate-800">
                            {record.beneficiaryName}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-[11px] text-slate-500">
                            {record.date} at {record.timestamp}
                          </span>
                          <span className="text-slate-300">•</span>
                          <span className="text-[11px] font-mono text-slate-500">
                            {record.paymentAccountReference}
                          </span>
                        </div>

                        {/* Biometric authorization indicator if applicable */}
                        {record.notes?.includes('Biometrically') && (
                          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-0.5">
                            <Fingerprint className="w-3 h-3 text-emerald-600" />
                            <span>Biometrically Authorized (FIDO2 Hardware Key Attested)</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Amount, Status Badge, and Action Buttons */}
                    <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                      <div className="text-left md:text-right">
                        <span className="text-base font-black text-slate-900 font-mono block">
                          {record.currency} {record.amount.toLocaleString()}
                        </span>
                        <div className="mt-1">
                          {isComplete ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Complete</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-300 animate-pulse">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>Pending</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action Button */}
                      <div className="flex items-center gap-2">
                        {isComplete ? (
                          <button
                            type="button"
                            onClick={() => setViewingPastReceipt(record)}
                            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#00A88F]" />
                            <span>View Receipt</span>
                          </button>
                        ) : isConsultation ? (
                          <button
                            type="button"
                            onClick={() => handleAuthorizePendingConsultation(record)}
                            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95"
                          >
                            <Fingerprint className="w-3.5 h-3.5" />
                            <span>Authorize Payment</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setViewingPastReceipt(record)}
                            className="px-3.5 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span>Track Order</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

            {settlementHistory.filter((item) => {
              const matchesSearch =
                item.title.toLowerCase().includes(recentActivitySearch.toLowerCase()) ||
                item.beneficiaryName.toLowerCase().includes(recentActivitySearch.toLowerCase()) ||
                item.settlementNumber.toLowerCase().includes(recentActivitySearch.toLowerCase());

              if (!matchesSearch) return false;
              const isComplete = item.status === 'complete' || item.status === 'settled' || item.status === 'escrow_cleared';
              const isPending = item.status === 'pending';

              if (recentActivityFilter === 'all') return true;
              if (recentActivityFilter === 'doctor_consultation') return item.category === 'doctor_consultation';
              if (recentActivityFilter === 'self_medication') return item.category === 'self_medication';
              if (recentActivityFilter === 'pending') return isPending;
              if (recentActivityFilter === 'complete') return isComplete;
              return true;
            }).length === 0 && (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="font-bold text-slate-800 text-sm">No activity records match your criteria</p>
                <p className="text-xs text-slate-500">
                  Try adjusting your search terms or filter selection.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* IN-PAGE DEDICATED VIEW: LOG NEW VITALS */}
      {/* ============================================================= */}
      {showLogMetricModal && (
        <div className="w-full my-6 bg-white rounded-3xl shadow-xl border border-teal-500/30 overflow-hidden flex flex-col animate-in fade-in duration-200">
          <div className="bg-[#071A2B] text-white p-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-base font-['Manrope']">Log Today's Health Vitals</h3>
                <p className="text-[11px] text-teal-300">Encrypted to your Sovereign Medical Profile</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowLogMetricModal(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-400" />
              <span>Back to Dashboard</span>
            </button>
          </div>

            <form onSubmit={handleSaveVitals} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Systolic BP (mmHg)
                  </label>
                  <input
                    type="number"
                    value={newSystolic}
                    onChange={(e) => setNewSystolic(e.target.value)}
                    required
                    min="70"
                    max="240"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-hidden focus:border-[#00A88F]"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Diastolic BP (mmHg)
                  </label>
                  <input
                    type="number"
                    value={newDiastolic}
                    onChange={(e) => setNewDiastolic(e.target.value)}
                    required
                    min="40"
                    max="140"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-hidden focus:border-[#00A88F]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Heart Rate (BPM)
                  </label>
                  <input
                    type="number"
                    value={newHeartRate}
                    onChange={(e) => setNewHeartRate(e.target.value)}
                    required
                    min="40"
                    max="200"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-hidden focus:border-[#00A88F]"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Fasting Glucose (mg/dL)
                  </label>
                  <input
                    type="number"
                    value={newGlucose}
                    onChange={(e) => setNewGlucose(e.target.value)}
                    required
                    min="40"
                    max="500"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 focus:outline-hidden focus:border-[#00A88F]"
                  />
                </div>
              </div>

              <div className="p-3 bg-teal-50/60 rounded-xl border border-teal-100 text-[11px] text-teal-900">
                Readings are automatically cross-checked against your target threshold (&lt;130/80 mmHg) and shared with Dr. Simao Lusimadio.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLogMetricModal(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl font-bold shadow-md transition active:scale-95 cursor-pointer"
                >
                  Save Reading
                </button>
              </div>
            </form>
          </div>
      )}

      {/* ============================================================= */}
      {/* IN-PAGE DEDICATED VIEW: DOCTOR BOOKING DIRECTORY */}
      {/* ============================================================= */}
      {showBookingModal && (
        <div className="w-full my-6 bg-white rounded-3xl shadow-xl border border-teal-500/30 overflow-hidden flex flex-col animate-in fade-in duration-200">
          <div className="bg-[#071A2B] text-white p-5 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base font-['Manrope']">Book Qualified Doctor Consultation</h3>
              <p className="text-[11px] text-teal-300">Verified medical specialists across the African continent</p>
            </div>
            <button
              type="button"
              onClick={() => setShowBookingModal(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-400" />
              <span>Back to Dashboard</span>
            </button>
          </div>

          <div className="p-6 space-y-3 overflow-y-auto text-xs">
              {DOCTORS_ROSTER.map((doctor) => {
                return (
                  <div
                    key={doctor.id}
                    className="p-4 rounded-2xl border border-slate-200 hover:border-[#00A88F] transition space-y-2 bg-slate-50/50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#071A2B] text-teal-400 flex items-center justify-center font-bold text-sm shrink-0">
                          {doctor.name.split(' ')[1]?.[0] || 'D'}
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">{doctor.name}</h4>
                          <p className="text-slate-600">{doctor.specialty}</p>
                          <span className="text-[10px] text-teal-800 font-mono">
                            {doctor.hospital} · {doctor.country}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-mono font-black text-slate-900 text-sm block">
                          {doctor.currency} {doctor.feeAmount.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-500">Telehealth Fee</span>
                      </div>
                    </div>

                    <p className="text-slate-600 text-[11px] leading-relaxed">
                      {doctor.bio}
                    </p>

                    <div className="pt-2 flex items-center justify-between border-t border-slate-200/60">
                      <span className="text-[10px] text-slate-500 font-mono">
                        Slots: {doctor.availableSlots[0]}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowBookingModal(false);
                          handleInitiateDoctorPayment(doctor);
                        }}
                        className="px-3.5 py-1.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-2xs"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Book & Pay ({doctor.currency} {doctor.feeAmount})</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
      )}

      {/* ============================================================= */}
      {/* IN-PAGE DEDICATED VIEW: TOP UP HEALTH WALLET */}
      {/* ============================================================= */}
      {showTopUpModal && (
        <div className="w-full my-6 bg-white rounded-3xl shadow-xl border border-teal-500/30 overflow-hidden flex flex-col animate-in fade-in duration-200">
          {/* Header */}
          <div className="bg-[#071A2B] text-white p-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base font-['Manrope']">Top Up Digital Health Wallet</h3>
                <p className="text-[11px] text-teal-300">Maintain adequate escrow liquidity for instant clinician bookings</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowTopUpModal(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-teal-400" />
              <span>Back to Dashboard</span>
            </button>
          </div>

            <form onSubmit={handleExecuteTopUp} className="p-6 space-y-5 overflow-y-auto text-xs">
              {/* Current Status Box */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between text-xs ${
                isLowBalance
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-teal-50/60 border-teal-200 text-slate-800'
              }`}>
                <div>
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                    Current Wallet Balance
                  </span>
                  <span className={`text-xl font-black font-mono ${isLowBalance ? 'text-amber-900' : 'text-[#00A88F]'}`}>
                    {selectedCountry.currencySymbol || 'KSh'} {sovereignWalletBalance.toLocaleString()}
                  </span>
                  {isLowBalance && (
                    <p className="text-[11px] text-amber-800 mt-0.5 font-semibold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Low Balance (Below {selectedCountry.currencySymbol || 'KSh'} {bookingThreshold.toLocaleString()} threshold)</span>
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">
                    Booking Threshold
                  </span>
                  <span className="text-sm font-bold font-mono text-slate-700">
                    {selectedCountry.currencySymbol || 'KSh'} {bookingThreshold.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Preset Amounts */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Select Quick Top-Up Preset:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[500, 1000, 2000, 5000].map((amt) => {
                    const isSelected = topUpAmountInput === amt.toString();
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setTopUpAmountInput(amt.toString())}
                        className={`py-2 px-1 rounded-xl border text-xs font-mono font-bold transition cursor-pointer text-center ${
                          isSelected
                            ? 'bg-[#071A2B] text-white border-[#071A2B] shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        +{selectedCountry.currencySymbol || 'KSh'} {amt.toLocaleString()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Amount Input */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">
                  Custom Deposit Amount ({selectedCountry.currencySymbol || 'KSh'})
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={topUpAmountInput}
                    onChange={(e) => setTopUpAmountInput(e.target.value)}
                    required
                    min="100"
                    max="100000"
                    placeholder="Enter amount..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900 font-bold focus:outline-hidden focus:ring-1 focus:ring-[#00A88F]"
                  />
                </div>
              </div>

              {/* Payment Rail Selector */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 block">
                  Payment Clearing Channel:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTopUpRail('mpesa')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition ${
                      topUpRail === 'mpesa'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold ring-1 ring-emerald-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <div>
                      <span className="block text-xs">Safaricom M-Pesa</span>
                      <span className="text-[10px] text-slate-400">Instant STK Prompt</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTopUpRail('mtn_momo')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition ${
                      topUpRail === 'mtn_momo'
                        ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold ring-1 ring-amber-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-amber-600" />
                    <div>
                      <span className="block text-xs">MTN Mobile Money</span>
                      <span className="text-[10px] text-slate-400">MoMo Switch</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTopUpRail('airtel_money')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition ${
                      topUpRail === 'airtel_money'
                        ? 'bg-rose-50 border-rose-400 text-rose-950 font-bold ring-1 ring-rose-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-rose-600" />
                    <div>
                      <span className="block text-xs">Airtel Money</span>
                      <span className="text-[10px] text-slate-400">Direct Push</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTopUpRail('card')}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition ${
                      topUpRail === 'card'
                        ? 'bg-blue-50 border-blue-400 text-blue-950 font-bold ring-1 ring-blue-300'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-blue-600" />
                    <div>
                      <span className="block text-xs">Debit Card</span>
                      <span className="text-[10px] text-slate-400">Visa / Mastercard</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Rail details */}
              {topUpRail !== 'card' ? (
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">
                    Mobile Money MSISDN Phone Number
                  </label>
                  <input
                    type="text"
                    value={topUpPhoneNumber}
                    onChange={(e) => setTopUpPhoneNumber(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900"
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">
                    Card Number
                  </label>
                  <input
                    type="text"
                    defaultValue="4242 •••• •••• 9812"
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-slate-900"
                  />
                </div>
              )}

              {/* Adjustable Low-Balance Alert Threshold */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-slate-700 font-bold">
                    <Sliders className="w-3.5 h-3.5 text-[#00A88F]" />
                    <span>Low-Balance Alert Threshold Configuration</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900 text-xs">
                    {selectedCountry.currencySymbol || 'KSh'} {bookingThreshold.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min="500"
                    max="5000"
                    step="500"
                    value={bookingThreshold}
                    onChange={(e) => setBookingThreshold(Number(e.target.value))}
                    className="w-full accent-[#00A88F] cursor-pointer"
                  />
                </div>
                <p className="text-[10px] text-slate-500">
                  When digital wallet reserves drop below this threshold, the dashboard displays low-balance warnings to safeguard automated doctor appointment escrow bookings.
                </p>
              </div>

              {/* Simulation Quick Testers */}
              <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100">
                <span>Quick Test Simulators:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleSimulateWalletBalance(450);
                      setShowTopUpModal(false);
                    }}
                    className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded font-bold border border-amber-200 cursor-pointer"
                  >
                    Simulate KSh 450 (Low)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleSimulateWalletBalance(4800);
                      setShowTopUpModal(false);
                    }}
                    className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded font-bold border border-emerald-200 cursor-pointer"
                  >
                    Simulate KSh 4,800 (OK)
                  </button>
                </div>
              </div>

              {/* Submit CTA */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isTopUpProcessing}
                  className="w-full py-3.5 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isTopUpProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Sending STK Prompt to {topUpPhoneNumber}...</span>
                    </>
                  ) : (
                    <>
                      <ArrowUpRight className="w-4 h-4" />
                      <span>
                        Deposit {selectedCountry.currencySymbol || 'KSh'} {parseFloat(topUpAmountInput || '0').toLocaleString()} to Wallet
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
      )}
    </div>
  );
};
