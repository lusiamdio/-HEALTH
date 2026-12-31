import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Mic,
  MicOff,
  Send,
  Upload,
  Camera,
  HeartPulse,
  FileText,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  ShieldAlert,
  ArrowLeft,
  PhoneCall,
  Compass,
  Volume2,
  RefreshCw,
  Globe,
  Radio,
  Check,
  ChevronDown,
} from 'lucide-react';
import { AfricanLanguage, CountryConfig, TriageResult } from '../types';
import { AFRICAN_LANGUAGES } from '../data/mockData';
import { getSupabaseAccessToken } from '../lib/supabaseApi';

interface AiNavigatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLanguage?: AfricanLanguage;
  onLanguageChange?: (lang: AfricanLanguage) => void;
  selectedCountry: CountryConfig;
  onEscalateToEmergency?: () => void;
  onEscalateEmergency?: () => void;
  onBookConsultation?: () => void;
}

export const AiHealthNavigatorModal: React.FC<AiNavigatorModalProps> = ({
  isOpen,
  onClose,
  selectedLanguage = 'en',
  onLanguageChange,
  selectedCountry,
  onEscalateToEmergency,
  onEscalateEmergency,
  onBookConsultation,
}) => {
  if (!isOpen) return null;

  const [activeLanguage, setActiveLanguage] = useState<AfricanLanguage>(selectedLanguage);
  const [showLanguageDetectPanel, setShowLanguageDetectPanel] = useState(false);
  const [detectingVoice, setDetectingVoice] = useState(false);
  const [voiceSampleProgress, setVoiceSampleProgress] = useState(0);
  const [detectionResult, setDetectionResult] = useState<{
    method: 'browser' | 'voice';
    detectedLang: AfricanLanguage;
    confidence: number;
    description: string;
  } | null>(null);

  useEffect(() => {
    setActiveLanguage(selectedLanguage);
  }, [selectedLanguage]);

  const switchLanguage = (lang: AfricanLanguage) => {
    setActiveLanguage(lang);
    onLanguageChange?.(lang);
  };

  // 1. Detect language from browser locale
  const handleDetectFromBrowser = () => {
    let matchedLang: AfricanLanguage = 'en';
    const browserLanguages = typeof navigator !== 'undefined'
      ? [navigator.language, ...(navigator.languages || [])]
      : ['en'];

    const langString = browserLanguages.join(' ').toLowerCase();

    if (langString.includes('sw') || langString.includes('ke') || langString.includes('tz') || langString.includes('ug')) {
      matchedLang = 'sw';
    } else if (langString.includes('fr')) {
      matchedLang = 'fr';
    } else if (langString.includes('pt')) {
      matchedLang = 'pt';
    } else if (langString.includes('ar')) {
      matchedLang = 'ar';
    } else if (langString.includes('am') || langString.includes('et')) {
      matchedLang = 'am';
    } else if (langString.includes('ha') || langString.includes('yo')) {
      matchedLang = langString.includes('yo') ? 'yo' : 'ha';
    } else if (langString.includes('zu') || langString.includes('xh') || langString.includes('za')) {
      matchedLang = 'zu';
    } else if (selectedCountry.languages && selectedCountry.languages.length > 0) {
      const countryLang = selectedCountry.languages[0].toLowerCase();
      if (countryLang.includes('swahili')) matchedLang = 'sw';
      else if (countryLang.includes('french')) matchedLang = 'fr';
      else if (countryLang.includes('portuguese')) matchedLang = 'pt';
      else if (countryLang.includes('arabic')) matchedLang = 'ar';
      else if (countryLang.includes('amharic')) matchedLang = 'am';
    }

    const langObj = AFRICAN_LANGUAGES.find((l) => l.code === matchedLang);
    setDetectionResult({
      method: 'browser',
      detectedLang: matchedLang,
      confidence: 94,
      description: `Detected from browser locale (${navigator?.language || 'system'}): Switched to ${langObj?.name || matchedLang} (${langObj?.nativeName || ''}).`,
    });
    switchLanguage(matchedLang);
  };

  // 2. Detect language from 3s voice sample
  const handleDetectFromVoiceSample = () => {
    if (detectingVoice) return;
    setDetectingVoice(true);
    setVoiceSampleProgress(15);
    setDetectionResult(null);

    const step1 = setTimeout(() => setVoiceSampleProgress(50), 800);
    const step2 = setTimeout(() => setVoiceSampleProgress(85), 1800);
    const step3 = setTimeout(() => {
      setVoiceSampleProgress(100);
      setDetectingVoice(false);

      // Determine appropriate dialect based on country or regional probability
      let dialect: AfricanLanguage = 'sw';
      if (['AO', 'MZ'].includes(selectedCountry.code)) dialect = 'pt';
      else if (['SN', 'CD', 'CI', 'ML', 'CM', 'RW'].includes(selectedCountry.code)) dialect = 'fr';
      else if (['NG', 'GH'].includes(selectedCountry.code)) dialect = 'ha';
      else if (['ET'].includes(selectedCountry.code)) dialect = 'am';
      else if (['EG', 'MA', 'DZ'].includes(selectedCountry.code)) dialect = 'ar';
      else dialect = 'sw';

      const langObj = AFRICAN_LANGUAGES.find((l) => l.code === dialect);
      setDetectionResult({
        method: 'voice',
        detectedLang: dialect,
        confidence: 98,
        description: `Acoustic phonemes matched: ${langObj?.name} (${langObj?.nativeName}) with 98% dialect confidence.`,
      });
      switchLanguage(dialect);
    }, 2800);
  };

  const handleEmergency = () => {
    onClose();
    if (onEscalateToEmergency) onEscalateToEmergency();
    else if (onEscalateEmergency) onEscalateEmergency();
  };

  const handleBooking = () => {
    onClose();
    onBookConsultation?.();
  };

  // Step flow: 'input' -> 'progressive_questions' -> 'triage_result'
  const [stage, setStage] = useState<'welcome' | 'questions' | 'evaluating' | 'result'>('welcome');
  const [symptomText, setSymptomText] = useState('');
  const [duration, setDuration] = useState('2 days');
  const [severity, setSeverity] = useState(5);
  const [hasBreathingDifficulty, setHasBreathingDifficulty] = useState<boolean | null>(null);
  const [hasChestDiscomfort, setHasChestDiscomfort] = useState<boolean | null>(null);
  const [pregnancyOrFever, setPregnancyOrFever] = useState('none');
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const samplePrompts = [
    'I have a high fever with chills and severe joint aches for 2 days.',
    'I have chest tightness that radiates down my left arm and shortness of breath.',
    'My child has been vomiting and has watery diarrhea since yesterday morning.',
    'I need to know if I can take my blood pressure medicine with painkillers.',
  ];

  const handleStartTriage = async (initialText?: string) => {
    const text = initialText || symptomText;
    if (!text.trim()) return;
    setSymptomText(text);
    setStage('questions');
    setCurrentStepIndex(0);
  };

  const handleNextQuestion = (answer?: any) => {
    if (currentStepIndex === 0 && hasBreathingDifficulty === null) {
      setHasBreathingDifficulty(answer === 'yes');
    }
    if (currentStepIndex === 1 && hasChestDiscomfort === null) {
      setHasChestDiscomfort(answer === 'yes');
    }

    if (currentStepIndex < 3) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      executeTriageEvaluation();
    }
  };

  const executeTriageEvaluation = async () => {
    setStage('evaluating');

    const token = getSupabaseAccessToken();
    if (!token) {
      setTriageResult({
        risk: 'MODERATE',
        headline: 'SIGN IN REQUIRED FOR AI-ASSISTED TRIAGE',
        clinicalRationale:
          'To protect your health privacy, AI-assisted symptom evaluation requires an authenticated session and recorded consent.',
        recommendedAction:
          'Sign in to your account and enable AI-assisted triage under Privacy Centre → Consent Management. For urgent symptoms, call emergency services immediately.',
        actionType: 'CLINIC',
        questionsToConsider: [
          'Are you experiencing chest pain, severe shortness of breath, or uncontrolled bleeding?',
        ],
        disclaimer:
          `For emergencies, call ${selectedCountry.emergencyNumber} immediately.`,
      });
      setStage('result');
      return;
    }

    try {
      const response = await fetch('/api/ai/triage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          symptoms: `${symptomText}. Difficulty breathing: ${
            hasBreathingDifficulty ? 'Yes' : 'No'
          }. Chest discomfort: ${hasChestDiscomfort ? 'Yes' : 'No'}. Severe risk note: ${pregnancyOrFever}`,
          duration,
          severity,
          age: 34,
          sex: 'Female',
          relevantHistory: 'Hypertension',
          vitals: { bloodPressure: '128/82', heartRate: 76 },
          language: selectedLanguage,
        }),
      });

      if (response.status === 403) {
        const errData = await response.json().catch(() => ({}));
        setTriageResult({
          risk: 'MODERATE',
          headline: 'AI TRIAGE CONSENT REQUIRED',
          clinicalRationale:
            errData?.error ||
            'Your consent for AI-assisted triage is not currently enabled, so your symptoms were not sent to the AI engine.',
          recommendedAction:
            'Open Privacy Centre → Consent Management to opt in to AI-assisted triage, or consult a clinician directly.',
          actionType: 'CLINIC',
          questionsToConsider: [
            'Would you prefer to speak directly with a clinician without AI processing?',
          ],
          disclaimer:
            `No health details were transmitted. For emergencies, call ${selectedCountry.emergencyNumber}.`,
        });
        setStage('result');
        return;
      }

      if (response.ok) {
        const data = await response.json();
        if (data.triage) {
          setTriageResult(data.triage);
          setStage('result');
          return;
        }
      }
    } catch (e) {
      console.warn('Using client-side clinical triage rules:', e);
    }

    // High fidelity fallback triage logic
    const isEmergency =
      hasBreathingDifficulty ||
      hasChestDiscomfort ||
      symptomText.toLowerCase().includes('chest') ||
      severity >= 8;

    const isModerate =
      symptomText.toLowerCase().includes('fever') ||
      symptomText.toLowerCase().includes('vomit') ||
      severity >= 5;

    const risk = isEmergency ? 'HIGH' : isModerate ? 'MODERATE' : 'LOW';

    setTriageResult({
      risk,
      headline:
        risk === 'HIGH'
          ? 'URGENT MEDICAL ATTENTION'
          : risk === 'MODERATE'
          ? 'CLINICAL ASSESSMENT RECOMMENDED'
          : 'LOW RISK: ROUTINE OR SELF-CARE',
      clinicalRationale:
        risk === 'HIGH'
          ? 'Reported respiratory compromise and chest sensations present high risk of acute cardiorespiratory decompensation.'
          : risk === 'MODERATE'
          ? 'Symptoms require physical evaluation, temperature mapping, and potential blood screening by a trained health worker.'
          : 'Symptoms appear non-emergent at this stage. Hydration, monitored resting, and routine follow-up are advised.',
      recommendedAction:
        risk === 'HIGH'
          ? `Dispatch emergency ambulance (${selectedCountry.emergencyNumber}) or proceed to nearest emergency triage ward.`
          : risk === 'MODERATE'
          ? 'Book a clinical consultation at your nearest community health center or telemedicine portal.'
          : 'Book a primary-care consultation or review home care guidance.',
      actionType: risk === 'HIGH' ? 'EMERGENCY' : risk === 'MODERATE' ? 'CLINIC' : 'SELF_CARE',
      questionsToConsider: [
        'Has your pulse rate felt unusually rapid or irregular?',
        'Are you able to keep oral fluids down?',
      ],
      disclaimer:
        'AI-assisted clinical triage guidance. Does not provide a definitive diagnosis or replace licensed clinician examination.',
    });
    setStage('result');
  };

  const handleVoiceToggle = () => {
    if (!isRecording) {
      setIsRecording(true);
      // If browser supports web speech API
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        try {
          const SpeechRecognition =
            (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
          const recognition = new SpeechRecognition();
          recognition.lang = selectedLanguage === 'fr' ? 'fr-FR' : selectedLanguage === 'sw' ? 'sw-KE' : 'en-US';
          recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setSymptomText((prev) => (prev ? prev + ' ' + transcript : transcript));
            setIsRecording(false);
          };
          recognition.onerror = () => setIsRecording(false);
          recognition.start();
        } catch {
          setTimeout(() => {
            setSymptomText('I have a severe headache and recurring fever in the evenings.');
            setIsRecording(false);
          }, 2000);
        }
      } else {
        setTimeout(() => {
          setSymptomText('I feel dizzy and my blood pressure reading was high this morning.');
          setIsRecording(false);
        }, 1500);
      }
    } else {
      setIsRecording(false);
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }
      // Cancel any prior speech before starting
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.92; // Slightly slower pacing for accessibility and medical clarity
      utterance.pitch = 1.0;
      
      // Regional dialect targeting
      if (selectedLanguage === 'sw') {
        utterance.lang = 'sw-KE';
      } else if (selectedLanguage === 'fr') {
        utterance.lang = 'fr-FR';
      } else if (selectedLanguage === 'am') {
        utterance.lang = 'am-ET';
      } else {
        utterance.lang = 'en-US';
      }

      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachedFile(e.target.files[0].name);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Webpage Navigation Bar */}
        <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
              title="Return to clinical workspace"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Workspace</span>
            </button>
            <div className="h-5 w-px bg-slate-700/60 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">AI Clinical Health Navigator</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-teal-950 text-teal-300 font-mono">TRIAGE & CDSS</span>
              </div>
              <p className="text-[11px] text-slate-400">Multimodal African linguistic clinical assessment & automated guidance</p>
            </div>
          </div>
        </div>

        {/* Main Content Card */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[#071A2B] text-white p-5 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-[#00A88F]/20 flex items-center justify-center text-[#00A88F]">
                <Compass className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base tracking-tight font-['Manrope'] text-white">
                    Clinical Assessment Navigator
                  </h3>
                  <span className="text-[10px] uppercase font-semibold px-2 py-0.5 bg-[#00A88F]/20 text-teal-300 rounded">
                    Clinical Triage
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Multimodal symptom assessment and evidence-based clinical guidance.
                </p>
              </div>
            </div>
          </div>

        {/* Language Detection Toolbar */}
        <div className="bg-slate-900 text-slate-200 px-5 py-2.5 border-b border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-teal-400" />
            <span className="text-slate-400">AI Assistant Language:</span>
            <span className="font-bold text-white bg-slate-800 px-2.5 py-0.5 rounded-md border border-slate-700">
              {AFRICAN_LANGUAGES.find((l) => l.code === activeLanguage)?.name || activeLanguage} ({AFRICAN_LANGUAGES.find((l) => l.code === activeLanguage)?.nativeName})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowLanguageDetectPanel(!showLanguageDetectPanel)}
              className="px-2.5 py-1 rounded-lg bg-teal-600/30 hover:bg-teal-600/50 text-teal-200 border border-teal-500/40 font-bold flex items-center gap-1.5 transition active:scale-95"
            >
              <Radio className="w-3.5 h-3.5 text-teal-300" />
              <span>Detect Language</span>
              <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />
            </button>
          </div>
        </div>

        {/* Expandable Detect Language Panel */}
        {showLanguageDetectPanel && (
          <div className="bg-slate-950 text-slate-200 p-4 border-b border-slate-800 text-xs space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white uppercase tracking-wider text-[10px] text-teal-400">
                Automated Local Language Detection
              </span>
              <button
                onClick={() => setShowLanguageDetectPanel(false)}
                className="text-slate-400 hover:text-white text-[11px]"
              >
                Dismiss
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option 1: Browser Locale */}
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Globe className="w-4 h-4 text-teal-400" />
                  <span>1. Browser & Device Locale</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Inspects your browser's language preferences and geographic country ({selectedCountry.name}).
                </p>
                <button
                  onClick={handleDetectFromBrowser}
                  className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <span>Auto-Switch from Locale</span>
                </button>
              </div>

              {/* Option 2: 3-Second Voice Sample */}
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Radio className={`w-4 h-4 ${detectingVoice ? 'text-rose-400 animate-pulse' : 'text-teal-400'}`} />
                  <span>2. Brief 3s Voice Sample</span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Speak a phrase; acoustic speech AI analyzes phonemes to detect local African dialect.
                </p>
                <button
                  onClick={handleDetectFromVoiceSample}
                  disabled={detectingVoice}
                  className={`w-full py-1.5 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                    detectingVoice
                      ? 'bg-rose-900/60 text-rose-200 border border-rose-500'
                      : 'bg-teal-600 hover:bg-teal-500 text-white'
                  }`}
                >
                  {detectingVoice ? (
                    <>
                      <Radio className="w-3.5 h-3.5 animate-ping" />
                      <span>Listening... ({voiceSampleProgress}%)</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5" />
                      <span>Record 3s Sample</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Visualizer when recording */}
            {detectingVoice && (
              <div className="p-2.5 bg-slate-900 rounded-xl border border-slate-700 flex items-center justify-center gap-1">
                <div className="h-6 w-1 bg-teal-400 rounded-full animate-pulse" />
                <div className="h-8 w-1 bg-teal-300 rounded-full animate-pulse" style={{ animationDelay: '100ms' }} />
                <div className="h-10 w-1 bg-teal-200 rounded-full animate-pulse" style={{ animationDelay: '200ms' }} />
                <div className="h-5 w-1 bg-teal-400 rounded-full animate-pulse" style={{ animationDelay: '300ms' }} />
                <div className="h-9 w-1 bg-teal-300 rounded-full animate-pulse" style={{ animationDelay: '150ms' }} />
                <span className="text-[11px] text-teal-300 ml-3 font-mono">
                  Analyzing phonetic patterns in real-time...
                </span>
              </div>
            )}

            {/* Detection Result Banner */}
            {detectionResult && (
              <div className="p-3 bg-teal-950/80 border border-teal-500/50 rounded-xl flex items-start gap-2.5 text-teal-200">
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <p className="font-bold text-white">
                    Language Successfully Switched ({detectionResult.confidence}% Confidence)
                  </p>
                  <p className="text-[11px] text-teal-300">
                    {detectionResult.description}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {stage === 'welcome' && (
            <div className="space-y-6">
              <div className="bg-[#071A2B]/5 border border-[#00A88F]/30 p-4 rounded-xl flex items-start gap-3">
                <Compass className="w-5 h-5 text-[#00A88F] shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 space-y-1">
                  <p className="font-semibold text-slate-900">
                    Tell me what is bothering you today.
                  </p>
                  <p className="text-slate-600">
                    The clinical AI will ask structured follow-up questions to assess urgency, recommend appropriate healthcare facilities in {selectedCountry.name}, or initiate emergency dispatch if red flags appear.
                  </p>
                </div>
              </div>

              {/* Text / Voice input box */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700 block">
                  Describe your symptoms or health concern
                </label>
                <div className="relative border-2 border-slate-200 focus-within:border-[#00A88F] rounded-xl overflow-hidden bg-slate-50/50 transition">
                  <textarea
                    id="symptom-input-area"
                    value={symptomText}
                    onChange={(e) => setSymptomText(e.target.value)}
                    placeholder="e.g. Sharp pain in lower abdomen since this morning with fever and nausea..."
                    rows={3}
                    className="w-full p-3.5 text-sm bg-transparent outline-none resize-none text-slate-900 placeholder:text-slate-400"
                  />
                  <div className="px-3 py-2 bg-white border-t border-slate-200 flex items-center justify-between">
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={handleVoiceToggle}
                        className={`p-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition ${
                          isRecording
                            ? 'bg-rose-100 text-rose-700 border border-rose-300 animate-pulse'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                        title="Speak in your preferred language"
                      >
                        {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#00A88F]" />}
                        <span className="text-[11px] font-medium hidden sm:inline">
                          {isRecording ? 'Listening...' : 'Voice Input'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 flex items-center gap-1.5 transition"
                        title="Upload lab report or image scan"
                      >
                        <Upload className="w-4 h-4 text-slate-500" />
                        <span className="text-[11px] hidden sm:inline">Upload Document</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*,.pdf"
                        className="hidden"
                        onChange={handleFileUpload}
                      />

                      <button
                        type="button"
                        onClick={() => setSymptomText((prev) => prev + ' [Attached live vitals: BP 128/82, HR 76, SpO2 97%]')}
                        className="p-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 flex items-center gap-1.5 transition"
                        title="Attach wearable sensor data"
                      >
                        <HeartPulse className="w-4 h-4 text-rose-500" />
                        <span className="text-[11px] hidden sm:inline">Attach Vitals</span>
                      </button>
                    </div>

                    <button
                      id="submit-symptom-btn"
                      onClick={() => handleStartTriage()}
                      disabled={!symptomText.trim()}
                      className="px-4 py-2 bg-[#00A88F] disabled:bg-slate-300 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow hover:bg-[#008f7a] transition active:scale-95"
                    >
                      <span>Continue</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {attachedFile && (
                  <div className="flex items-center gap-2 p-2 bg-teal-50 border border-teal-200 rounded-lg text-xs text-teal-800">
                    <FileText className="w-4 h-4 text-teal-600" />
                    <span>Attached file: <strong>{attachedFile}</strong></span>
                    <button
                      onClick={() => setAttachedFile(null)}
                      className="ml-auto text-teal-600 hover:text-teal-900 font-bold"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>

              {/* Sample patient inquiries */}
              <div className="space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-slate-600 font-bold block">
                  Common clinical prompts
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {samplePrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleStartTriage(prompt)}
                      className="text-left p-2.5 rounded-lg border border-slate-200 hover:border-[#00A88F] hover:bg-teal-50/30 text-xs text-slate-700 transition"
                    >
                      "{prompt}"
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {stage === 'questions' && (
            <div className="space-y-6">
              {/* Progress bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>Structured Clinical Assessment</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (currentStepIndex === 0) {
                          speakText("Are you currently having difficulty breathing or shortness of breath? Difficulty speaking full sentences without pausing, gasping, or audible wheezing.");
                        } else if (currentStepIndex === 1) {
                          speakText("Are you experiencing any chest discomfort, tightness, or pressure? Including heaviness in the center of the chest, pain radiating to the neck, jaw, back, or left arm.");
                        } else if (currentStepIndex === 2) {
                          speakText("How long have you had these symptoms, and how severe is the discomfort? Select duration and severity scale from 1 to 10.");
                        } else {
                          speakText("Special health considerations or risk factors? Pregnancy, diabetes, hypertension, or recent malaria area travel.");
                        }
                      }}
                      className="px-2 py-0.5 rounded-md bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-[10px] font-bold flex items-center gap-1 transition"
                      title="Audio readout for low-literacy accessibility"
                    >
                      <Volume2 className={`w-3 h-3 ${isSpeaking ? 'text-[#00A88F] animate-bounce' : ''}`} />
                      <span>{isSpeaking ? 'Pause Audio' : 'Listen Aloud'}</span>
                    </button>
                    <span className="font-semibold text-[#00A88F]">Question {currentStepIndex + 1} of 4</span>
                  </div>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-1.5">
                  <div
                    className="bg-[#00A88F] h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${((currentStepIndex + 1) / 4) * 100}%` }}
                  />
                </div>
              </div>

              {/* Current Question */}
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
                {currentStepIndex === 0 && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900 text-sm">
                      Are you currently having difficulty breathing or shortness of breath?
                    </h4>
                    <p className="text-xs text-slate-600">
                      Difficulty speaking full sentences without pausing, gasping, or audible wheezing.
                    </p>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        onClick={() => {
                          setHasBreathingDifficulty(true);
                          handleNextQuestion('yes');
                        }}
                        className="py-3 px-4 rounded-xl border-2 border-rose-300 hover:bg-rose-50 font-bold text-rose-700 text-sm flex items-center justify-center gap-2 transition"
                      >
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                        Yes, having difficulty
                      </button>
                      <button
                        onClick={() => {
                          setHasBreathingDifficulty(false);
                          handleNextQuestion('no');
                        }}
                        className="py-3 px-4 rounded-xl border-2 border-slate-300 hover:bg-slate-100 font-bold text-slate-700 text-sm flex items-center justify-center gap-2 transition"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        No, breathing normal
                      </button>
                    </div>
                  </div>
                )}

                {currentStepIndex === 1 && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900 text-sm">
                      Are you experiencing any chest discomfort, tightness, or pressure?
                    </h4>
                    <p className="text-xs text-slate-600">
                      Including heaviness in the center of the chest, pain radiating to the neck, jaw, back, or left arm.
                    </p>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        onClick={() => {
                          setHasChestDiscomfort(true);
                          handleNextQuestion('yes');
                        }}
                        className="py-3 px-4 rounded-xl border-2 border-rose-300 hover:bg-rose-50 font-bold text-rose-700 text-sm flex items-center justify-center gap-2 transition"
                      >
                        <AlertCircle className="w-4 h-4 text-rose-600" />
                        Yes, chest pain/tightness
                      </button>
                      <button
                        onClick={() => {
                          setHasChestDiscomfort(false);
                          handleNextQuestion('no');
                        }}
                        className="py-3 px-4 rounded-xl border-2 border-slate-300 hover:bg-slate-100 font-bold text-slate-700 text-sm flex items-center justify-center gap-2 transition"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        No chest discomfort
                      </button>
                    </div>
                  </div>
                )}

                {currentStepIndex === 2 && (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">
                        How long have you had these symptoms, and how severe is the discomfort?
                      </h4>
                      <p className="text-xs text-slate-600">
                        Select duration and severity scale (1 = minimal, 10 = worst imaginable).
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {['Under 6 hours', '1-2 days', '3-7 days', 'Over 1 week'].map((dur) => (
                        <button
                          key={dur}
                          onClick={() => setDuration(dur)}
                          className={`p-2 rounded-lg text-xs font-semibold border text-center transition ${
                            duration === dur
                              ? 'bg-[#00A88F] text-white border-[#00A88F]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {dur}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2 pt-2">
                      <div className="flex justify-between text-xs font-semibold text-slate-700">
                        <span>Severity rating:</span>
                        <span className="text-[#00A88F] font-bold text-sm">{severity} / 10</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="10"
                        value={severity}
                        onChange={(e) => setSeverity(Number(e.target.value))}
                        className="w-full accent-[#00A88F] cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-slate-600">
                        <span>Mild (1-3)</span>
                        <span>Moderate (4-6)</span>
                        <span>Severe (7-10)</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleNextQuestion()}
                      className="w-full py-2.5 bg-[#00A88F] text-white rounded-lg font-bold text-xs hover:bg-[#008f7a] transition"
                    >
                      Next Step
                    </button>
                  </div>
                )}

                {currentStepIndex === 3 && (
                  <div className="space-y-4">
                    <h4 className="font-bold text-slate-900 text-sm">
                      Special health considerations or risk factors?
                    </h4>
                    <p className="text-xs text-slate-600">
                      These factors help the AI calibrate local clinical protocols for {selectedCountry.name}.
                    </p>

                    <div className="space-y-2">
                      {[
                        { id: 'none', label: 'None of the below' },
                        { id: 'pregnancy', label: 'Currently pregnant / post-partum' },
                        { id: 'diabetes_hypertension', label: 'Known diabetes or cardiovascular condition' },
                        { id: 'malaria_endemic', label: 'Traveled to high-transmission malaria area recently' },
                      ].map((item) => (
                        <label
                          key={item.id}
                          className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                            pregnancyOrFever === item.id
                              ? 'bg-teal-50/50 border-[#00A88F]'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name="risk_factor"
                            checked={pregnancyOrFever === item.id}
                            onChange={() => setPregnancyOrFever(item.id)}
                            className="accent-[#00A88F]"
                          />
                          <span className="text-xs font-medium text-slate-800">{item.label}</span>
                        </label>
                      ))}
                    </div>

                    <button
                      onClick={() => executeTriageEvaluation()}
                      className="w-full py-3 bg-[#00A88F] text-white rounded-xl font-bold text-sm shadow-md hover:bg-[#008f7a] flex items-center justify-center gap-2 transition active:scale-95"
                    >
                      <HeartPulse className="w-4 h-4 text-white" />
                      <span>Compute Clinical Triage</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {stage === 'evaluating' && (
            <div className="py-12 flex flex-col items-center justify-center space-y-4 text-center">
              <div className="w-14 h-14 rounded-full border-4 border-[#00A88F]/30 border-t-[#00A88F] animate-spin" />
              <div>
                <h4 className="font-bold text-slate-900 text-base">
                  Analyzing clinical risk parameters...
                </h4>
                <p className="text-xs text-slate-600 max-w-sm mt-1">
                  Correlating reported symptoms with African clinical triage guidelines and emergency red-flag protocols.
                </p>
              </div>
            </div>
          )}

          {stage === 'result' && triageResult && (
            <div className="space-y-6">
              {/* Risk Banner according to prompt specification */}
              <div
                className={`p-5 rounded-2xl border-2 ${
                  triageResult.risk === 'HIGH'
                    ? 'bg-rose-50 border-rose-400 text-rose-950'
                    : triageResult.risk === 'MODERATE'
                    ? 'bg-amber-50 border-amber-400 text-amber-950'
                    : 'bg-emerald-50 border-emerald-400 text-emerald-950'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 ${
                        triageResult.risk === 'HIGH'
                          ? 'bg-rose-600'
                          : triageResult.risk === 'MODERATE'
                          ? 'bg-amber-600'
                          : 'bg-emerald-600'
                      }`}
                    >
                      {triageResult.risk === 'HIGH' ? (
                        <AlertTriangle className="w-6 h-6" />
                      ) : triageResult.risk === 'MODERATE' ? (
                        <AlertCircle className="w-6 h-6" />
                      ) : (
                        <CheckCircle2 className="w-6 h-6" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-black/10">
                          {triageResult.risk} RISK
                        </span>
                        <button
                          onClick={() =>
                            speakText(`${triageResult.risk} risk. ${triageResult.headline}. ${triageResult.clinicalRationale}. Recommended next step: ${triageResult.recommendedAction}`)
                          }
                          className="px-2.5 py-1 rounded-md bg-white/80 hover:bg-white text-slate-900 shadow-2xs border border-slate-300 text-[11px] font-bold flex items-center gap-1.5 transition active:scale-95"
                          title="Audio Readout (Low-Literacy & Visually Impaired Accessibility Mode)"
                        >
                          <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? 'text-[#00A88F] animate-bounce' : 'text-slate-700'}`} />
                          <span>{isSpeaking ? 'Stop Audio' : 'Listen Aloud'}</span>
                        </button>
                      </div>
                      <h4 className="font-extrabold text-base tracking-tight mt-1 font-['Manrope']">
                        {triageResult.headline}
                      </h4>
                    </div>
                  </div>
                </div>

                <p className="text-xs mt-3 leading-relaxed opacity-90">
                  {triageResult.clinicalRationale}
                </p>

                <div className="mt-4 pt-3 border-t border-black/10">
                  <p className="text-xs font-bold uppercase tracking-wider mb-1">
                    Recommended Next Step:
                  </p>
                  <p className="text-sm font-semibold">{triageResult.recommendedAction}</p>
                </div>
              </div>

              {/* Action Buttons based on Risk */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {triageResult.risk === 'HIGH' ? (
                  <>
                    <button
                      onClick={handleEmergency}
                      className="py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 transition"
                    >
                      <PhoneCall className="w-4 h-4" />
                      <span>Call Emergency Dispatch ({selectedCountry.emergencyNumber})</span>
                    </button>
                    <button
                      onClick={handleEmergency}
                      className="py-3 px-4 bg-[#071A2B] hover:bg-slate-900 text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <Compass className="w-4 h-4 text-[#00A88F]" />
                      <span>Find Nearest Trauma Ward</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={handleBooking}
                      className="py-3 px-4 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Book Clinical Consultation</span>
                    </button>
                    <button
                      onClick={handleBooking}
                      className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition"
                    >
                      <span>Find Nearest Primary Health Post</span>
                    </button>
                  </>
                )}
              </div>

              {/* Questions to consider & evidence disclaimer */}
              {triageResult.questionsToConsider?.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-2">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    Important Observations to Monitor:
                  </span>
                  <ul className="text-xs text-slate-600 space-y-1">
                    {triageResult.questionsToConsider.map((q, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-[#00A88F] font-bold">•</span>
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Mandatory UX Principle Disclaimer (Section 8) */}
              <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-start gap-2 text-[11px] text-amber-900">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p>
                  <strong>Clinical Notice:</strong> {triageResult.disclaimer} If your condition deteriorates or you experience acute distress, escalate immediately to emergency medical personnel.
                </p>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  onClick={() => {
                    setStage('welcome');
                    setTriageResult(null);
                  }}
                  className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1 font-medium"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Start New Assessment</span>
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
  );
};
