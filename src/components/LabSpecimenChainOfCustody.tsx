import React, { useState } from 'react';
import {
  Microscope,
  Truck,
  Building2,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Search,
  Filter,
  Plus,
  ArrowRight,
  Thermometer,
  Lock,
  FileText,
  User,
  MapPin,
  ExternalLink,
  ChevronRight,
  GripVertical,
  RotateCcw,
  QrCode,
  Download,
  Printer,
  X,
  ArrowLeft,
} from 'lucide-react';
import { SpecimenCustodyRecord, CustodyStageId, CustodyHandoffLog, CountryConfig } from '../types';

interface LabSpecimenChainOfCustodyProps {
  selectedCountry: CountryConfig;
}

export const CUSTODY_STAGES: Array<{
  id: CustodyStageId;
  name: string;
  shortTitle: string;
  description: string;
  icon: React.ElementType;
  badgeColor: string;
  borderColor: string;
  bgLight: string;
}> = [
  {
    id: 'collection',
    name: '1. Collection Point',
    shortTitle: 'Collection',
    description: 'Field clinic / CHW sampling & tamper seal affixed',
    icon: Building2,
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-300',
    borderColor: 'border-amber-300',
    bgLight: 'bg-amber-50/50',
  },
  {
    id: 'transit',
    name: '2. Cold-Chain Transit',
    shortTitle: 'Transit',
    description: 'Active refrigerated cooler or drone courier flight',
    icon: Truck,
    badgeColor: 'bg-sky-100 text-sky-900 border-sky-300',
    borderColor: 'border-sky-300',
    bgLight: 'bg-sky-50/50',
  },
  {
    id: 'reception',
    name: '3. Central Reception',
    shortTitle: 'Reception',
    description: 'Accessioning triage, barcode scan & centrifuging',
    icon: Lock,
    badgeColor: 'bg-indigo-100 text-indigo-900 border-indigo-300',
    borderColor: 'border-indigo-300',
    bgLight: 'bg-indigo-50/50',
  },
  {
    id: 'analysis',
    name: '4. Diagnostic Analysis',
    shortTitle: 'Analysis',
    description: 'GeneXpert PCR, automated biochemistry, sequencing',
    icon: Cpu,
    badgeColor: 'bg-purple-100 text-purple-900 border-purple-300',
    borderColor: 'border-purple-300',
    bgLight: 'bg-purple-50/50',
  },
  {
    id: 'verified',
    name: '5. Result Dispatched',
    shortTitle: 'Verified',
    description: 'Clinical pathologist validation & EHR sync complete',
    icon: CheckCircle2,
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    borderColor: 'border-emerald-300',
    bgLight: 'bg-emerald-50/50',
  },
];

export const INITIAL_SPECIMENS: SpecimenCustodyRecord[] = [
  {
    id: 'LAB-2026-00281',
    patientName: 'Samuel Ochieng',
    patientId: 'PAT-KE-4821',
    patientAge: 46,
    testType: 'GeneXpert MTB/RIF Sputum Assay',
    specimenType: 'Sputum',
    priority: 'stat',
    collectionPoint: 'Kibera District Outpost Health Post',
    currentStage: 'analysis',
    tamperSealId: 'SEAL-KE-99412',
    currentTemperatureC: 4.2,
    tempRequiredRange: '2°C – 8°C (Cold-chain required)',
    coldChainCompliant: true,
    collectedAt: 'Today, 08:15 AM',
    currentCustodian: 'Dr. Angela Kariuki (Chief Pathologist)',
    currentLocation: 'Central Molecular Microbiology Lab (Room 3B)',
    result: 'Processing Cartridge C-04 • Rifampicin resistance gene target',
    flag: 'critical',
    history: [
      {
        timestamp: 'Today, 08:15 AM',
        stage: 'collection',
        stageName: 'Sample Collection & Sealing',
        custodian: 'Nurse Mercy Nduta',
        role: 'Field Phlebotomist',
        facility: 'Kibera District Outpost Health Post',
        temperatureC: 4.0,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Sputum expectoration sample collected in sterile container. Tamper seal SEAL-KE-99412 locked.',
        signatureHash: 'sha256:8f9a2b0c1e4d...mercy.nduta',
      },
      {
        timestamp: 'Today, 08:50 AM',
        stage: 'transit',
        stageName: 'Custody Handoff to Courier',
        custodian: 'Zipline Drone Pod #4 / Moses Kiprono',
        role: 'Cold-Chain Flight Operator',
        facility: 'Urban Transit Hub Alpha',
        temperatureC: 4.1,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Smart cooler telemetry online. Constant 4.1°C monitored via Bluetooth beacon.',
        signatureHash: 'sha256:7c4e1a9d3f...zipline.ops',
      },
      {
        timestamp: 'Today, 09:30 AM',
        stage: 'reception',
        stageName: 'Central Intake & Accessioning',
        custodian: 'Lab Tech Harrison Otieno',
        role: 'Specimen Accessioning Officer',
        facility: 'National Referral Hospital Central Diagnostic Hub',
        temperatureC: 4.3,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Accession scanned into LIMS. Seal integrity verified unbroken. Centrifuged at 3000 RPM.',
        signatureHash: 'sha256:3a1b9e8c2d...harrison.otieno',
      },
      {
        timestamp: 'Today, 10:05 AM',
        stage: 'analysis',
        stageName: 'GeneXpert MTB/RIF Cartridge Run',
        custodian: 'Dr. Angela Kariuki',
        role: 'Senior Clinical Microbiologist',
        facility: 'National Referral Hospital Central Diagnostic Hub',
        temperatureC: 4.2,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Specimen loaded into GeneXpert Module 2. 45-minute multiplex real-time PCR assay running.',
        signatureHash: 'sha256:9d2f4e6a8b...angela.kariuki',
      },
    ],
  },
  {
    id: 'LAB-2026-00282',
    patientName: 'Sarah M.',
    patientId: 'PAT-88301',
    patientAge: 34,
    testType: 'Comprehensive Metabolic Panel (CMP)',
    specimenType: 'Blood',
    priority: 'routine',
    collectionPoint: 'Kibera Community Health Center',
    currentStage: 'verified',
    tamperSealId: 'SEAL-KE-88192',
    currentTemperatureC: 4.8,
    tempRequiredRange: '2°C – 8°C (Serum separator tube)',
    coldChainCompliant: true,
    collectedAt: 'Sep 22, 2026 09:00 AM',
    currentCustodian: 'EHR Cloud Server & Dr. Angela Kariuki',
    currentLocation: 'Diagnostic Archive & Patient Health Record',
    result: 'eGFR 94 mL/min, Creatinine 74 µmol/L, ALT 22 U/L (All Within Normal Limits)',
    flag: 'normal',
    history: [
      {
        timestamp: 'Sep 22, 09:00 AM',
        stage: 'collection',
        stageName: 'Venipuncture Draw',
        custodian: 'CHW Phlebotomist John Otieno',
        role: 'Community Health Worker',
        facility: 'Kibera Community Clinic',
        temperatureC: 4.5,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Serum separator tube filled, mixed 5x gently.',
        signatureHash: 'sha256:5b8a9c...john.otieno',
      },
      {
        timestamp: 'Sep 22, 10:15 AM',
        stage: 'transit',
        stageName: 'Motorcycle Cold-Box Transport',
        custodian: 'Express Health Logistics Driver Peter',
        role: 'Specimen Courier',
        facility: 'En Route to Central Lab',
        temperatureC: 4.6,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Ice gel packs inspected, digital data-logger green.',
        signatureHash: 'sha256:2d4c7f...peter.courier',
      },
      {
        timestamp: 'Sep 22, 11:30 AM',
        stage: 'reception',
        stageName: 'Barcode Accession & Serum Separation',
        custodian: 'Harrison Otieno',
        role: 'Intake Officer',
        facility: 'Central Lab',
        temperatureC: 4.8,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Hemolysis check passed. Zero clot artifacts.',
        signatureHash: 'sha256:1a8f9b...harrison',
      },
      {
        timestamp: 'Sep 22, 01:10 PM',
        stage: 'analysis',
        stageName: 'Cobas c311 Chemistry Auto-Analyzer Run',
        custodian: 'Lab Biochemist Faith Nduta',
        role: 'Biochemist',
        facility: 'Clinical Chemistry Section',
        temperatureC: 5.0,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Quality control calibrators validated prior to run.',
        signatureHash: 'sha256:4e7b1a...faith.nduta',
      },
      {
        timestamp: 'Sep 22, 02:45 PM',
        stage: 'verified',
        stageName: 'Clinical Validation & SMS Dispatch',
        custodian: 'Dr. Angela Kariuki',
        role: 'Consultant Pathologist',
        facility: 'Pathology Review Station',
        temperatureC: 4.8,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Electronic result signed. HL7 FHIR Observation resource dispatched to patient portal.',
        signatureHash: 'sha256:9a3f2c...dr.kariuki.md',
      },
    ],
  },
  {
    id: 'LAB-2026-00283',
    patientName: 'Baby Kiprono',
    patientId: 'PAT-KE-9104',
    patientAge: 1.2,
    testType: 'Plasmodium falciparum Malaria PCR & Thin Smear',
    specimenType: 'Blood',
    priority: 'stat',
    collectionPoint: 'Turkana Mobile Outreach Unit',
    currentStage: 'transit',
    tamperSealId: 'SEAL-TK-44109',
    currentTemperatureC: 3.8,
    tempRequiredRange: '2°C – 8°C (EDTA Microtainer)',
    coldChainCompliant: true,
    collectedAt: 'Today, 09:30 AM',
    currentCustodian: 'SkyHealth Drone Flight Direct #TK-18',
    currentLocation: 'En Route to Lodwar Regional Diagnostic Center',
    result: null,
    flag: 'critical',
    history: [
      {
        timestamp: 'Today, 09:30 AM',
        stage: 'collection',
        stageName: 'Fingerstick Blood Sampling & Rapid Smear',
        custodian: 'CHW Faith Chebet',
        role: 'Lead Outreach Nurse',
        facility: 'Turkana Mobile Outreach Unit',
        temperatureC: 3.5,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Infant presenting with 39.8°C fever. Rapid RDT positive; confirmatory EDTA micro-sample sealed for PCR typing.',
        signatureHash: 'sha256:4b1a8d...faith.chebet',
      },
      {
        timestamp: 'Today, 09:55 AM',
        stage: 'transit',
        stageName: 'Autonomous Drone Pod Launch',
        custodian: 'SkyHealth Flight Controller',
        role: 'Drone Logistics Coordinator',
        facility: 'Turkana Drone Launchpad #1',
        temperatureC: 3.8,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Flight path ETA: 22 minutes to Lodwar Regional Lab. Continuous satellite telemetry stream active.',
        signatureHash: 'sha256:6e9f2a...skyhealth.auto',
      },
    ],
  },
  {
    id: 'LAB-2026-00284',
    patientName: 'Esther Mwangi',
    patientId: 'PAT-KE-1982',
    patientAge: 29,
    testType: 'Urine Dipstick, Culture & Antimicrobial Susceptibility',
    specimenType: 'Urine',
    priority: 'urgent',
    collectionPoint: 'Kibera District Outpost Health Post',
    currentStage: 'reception',
    tamperSealId: 'SEAL-KE-33019',
    currentTemperatureC: 5.2,
    tempRequiredRange: '2°C – 8°C (Sterile boric acid preservative)',
    coldChainCompliant: true,
    collectedAt: 'Today, 10:15 AM',
    currentCustodian: 'Technician Harrison Otieno',
    currentLocation: 'Accessioning Station Desk #2',
    result: null,
    flag: null,
    history: [
      {
        timestamp: 'Today, 10:15 AM',
        stage: 'collection',
        stageName: 'Midstream Clean Catch Collection',
        custodian: 'Nurse Mercy Nduta',
        role: 'Field Phlebotomist',
        facility: 'Kibera District Outpost Health Post',
        temperatureC: 5.0,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Boric acid transport container sealed. Dipstick positive for leukocyte esterase.',
        signatureHash: 'sha256:7f1b2c...mercy.nduta',
      },
      {
        timestamp: 'Today, 10:40 AM',
        stage: 'transit',
        stageName: 'Rapid Urban Courier Transfer',
        custodian: 'Courier Kiprono',
        role: 'Urban Runner',
        facility: 'En Route to Central Lab',
        temperatureC: 5.1,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Hand delivered in insulated cold-pack carrier.',
        signatureHash: 'sha256:8b4c9e...courier.kiprono',
      },
      {
        timestamp: 'Today, 11:05 AM',
        stage: 'reception',
        stageName: 'Central Intake Barcode Verification',
        custodian: 'Technician Harrison Otieno',
        role: 'Intake Officer',
        facility: 'National Referral Hospital Central Diagnostic Hub',
        temperatureC: 5.2,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Plate inoculation queued for MacConkey & Blood Agar incubators.',
        signatureHash: 'sha256:1e3f7a...harrison.otieno',
      },
    ],
  },
  {
    id: 'LAB-2026-00285',
    patientName: 'Amina Belkacem',
    patientId: 'PAT-KE-5541',
    patientAge: 24,
    testType: 'Cholera Stool Culture & Vibrio PCR Assay',
    specimenType: 'Stool',
    priority: 'stat',
    collectionPoint: 'Garissa Riverine Health Post',
    currentStage: 'collection',
    tamperSealId: 'SEAL-GR-10822',
    currentTemperatureC: 4.0,
    tempRequiredRange: 'Cary-Blair transport medium (2°C – 8°C)',
    coldChainCompliant: true,
    collectedAt: 'Today, 11:20 AM',
    currentCustodian: 'Community Nurse Fatima Duale',
    currentLocation: 'Garissa Riverine Field Clinic Sampling Room',
    result: null,
    flag: 'critical',
    history: [
      {
        timestamp: 'Today, 11:20 AM',
        stage: 'collection',
        stageName: 'Cary-Blair Inoculation & Biohazard Packaging',
        custodian: 'Nurse Fatima Duale',
        role: 'Epidemic Response Clinician',
        facility: 'Garissa Riverine Health Post',
        temperatureC: 4.0,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Profuse rice-water stool. Patient in rehydration ward. Triple biohazard packaging applied with seal SEAL-GR-10822. Awaiting drone pickup.',
        signatureHash: 'sha256:9c8e2b...fatima.duale',
      },
    ],
  },
  {
    id: 'LAB-2026-00286',
    patientName: 'David Njoroge',
    patientId: 'PAT-KE-7712',
    patientAge: 64,
    testType: 'Automated Full Hemogram & Platelet Count',
    specimenType: 'Blood',
    priority: 'routine',
    collectionPoint: 'St. Jude Sub-County Clinic',
    currentStage: 'analysis',
    tamperSealId: 'SEAL-SJ-99120',
    currentTemperatureC: 4.6,
    tempRequiredRange: '2°C – 8°C (K2-EDTA)',
    coldChainCompliant: true,
    collectedAt: 'Today, 08:45 AM',
    currentCustodian: 'Technologist Grace Wanjiku',
    currentLocation: 'Hematology Auto-Analyzer Bay',
    result: 'Running 5-part differential on Sysmex XN-550',
    flag: null,
    history: [
      {
        timestamp: 'Today, 08:45 AM',
        stage: 'collection',
        stageName: 'Venipuncture Draw',
        custodian: 'Nurse Grace',
        role: 'Clinic Phlebotomist',
        facility: 'St. Jude Clinic',
        temperatureC: 4.4,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: '4mL EDTA whole blood.',
        signatureHash: 'sha256:3d7a1b...nurse.grace',
      },
      {
        timestamp: 'Today, 09:20 AM',
        stage: 'transit',
        stageName: 'Scheduled Clinic Shuttle Courier',
        custodian: 'Transit Driver Martin',
        role: 'Courier',
        facility: 'En Route to Central Lab',
        temperatureC: 4.5,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Cooler box temperature logged at 4.5°C.',
        signatureHash: 'sha256:6a2f8c...martin.courier',
      },
      {
        timestamp: 'Today, 10:00 AM',
        stage: 'reception',
        stageName: 'Intake Accessioning',
        custodian: 'Harrison Otieno',
        role: 'Intake Officer',
        facility: 'Central Lab',
        temperatureC: 4.6,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'intact',
        notes: 'Barcode matched requisition.',
        signatureHash: 'sha256:9b1c4e...harrison',
      },
      {
        timestamp: 'Today, 10:45 AM',
        stage: 'analysis',
        stageName: 'Sysmex Hematology Flow Cytometry Analysis',
        custodian: 'Technologist Grace Wanjiku',
        role: 'Hematology Specialist',
        facility: 'Central Lab Hematology Bay',
        temperatureC: 4.6,
        temperatureStatus: 'optimal',
        tamperSealStatus: 'inspected',
        notes: 'Automated 5-part differential underway.',
        signatureHash: 'sha256:2f4e8a...grace.wanjiku',
      },
    ],
  },
];

export const LabSpecimenChainOfCustody: React.FC<LabSpecimenChainOfCustodyProps> = ({ selectedCountry }) => {
  const [specimens, setSpecimens] = useState<SpecimenCustodyRecord[]>(INITIAL_SPECIMENS);
  const [draggedSpecimenId, setDraggedSpecimenId] = useState<string | null>(null);
  const [activeDropStage, setActiveDropStage] = useState<CustodyStageId | null>(null);
  const [selectedSpecimen, setSelectedSpecimen] = useState<SpecimenCustodyRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'stat' | 'urgent' | 'routine'>('all');
  const [specimenFilter, setSpecimenFilter] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // New Specimen Form State
  const [newForm, setNewForm] = useState({
    patientName: '',
    patientAge: 30,
    testType: 'GeneXpert MTB/RIF Sputum Assay',
    specimenType: 'Blood' as SpecimenCustodyRecord['specimenType'],
    priority: 'urgent' as SpecimenCustodyRecord['priority'],
    collectionPoint: `${selectedCountry.name} Community Health Outpost`,
    notes: '',
  });

  // Handle Drag Start
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedSpecimenId(id);
  };

  // Handle Drag End
  const handleDragEnd = () => {
    setDraggedSpecimenId(null);
    setActiveDropStage(null);
  };

  // Handle Drag Over
  const handleDragOver = (e: React.DragEvent, stageId: CustodyStageId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (activeDropStage !== stageId) {
      setActiveDropStage(stageId);
    }
  };

  // Move Specimen to a New Custody Stage & record verifiable cryptographic custody log
  const moveSpecimenToStage = (specimenId: string, targetStage: CustodyStageId) => {
    setSpecimens((prev) =>
      prev.map((spec) => {
        if (spec.id !== specimenId) return spec;
        if (spec.currentStage === targetStage) return spec;

        const stageConfig = CUSTODY_STAGES.find((s) => s.id === targetStage);
        const nowFormatted = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        let newCustodian = spec.currentCustodian;
        let newLocation = spec.currentLocation;
        let newNotes = `Specimen chain of custody transferred to ${stageConfig?.name}`;
        let newResult = spec.result;
        let newFlag = spec.flag;

        if (targetStage === 'collection') {
          newCustodian = 'Nurse Mercy Nduta (Field Clinician)';
          newLocation = spec.collectionPoint;
          newNotes = 'Specimen re-accessioned at collection point for verification.';
        } else if (targetStage === 'transit') {
          newCustodian = 'Autonomous SkyHealth Drone Pod / Cold Courier';
          newLocation = `Cold-Chain Transit to ${selectedCountry.primaryHospital}`;
          newNotes = 'Cold-box seal inspected (4.1°C). Ambient telemetry synchronized.';
        } else if (targetStage === 'reception') {
          newCustodian = 'Technician Harrison Otieno (Accessioning Officer)';
          newLocation = `${selectedCountry.primaryHospital} Central Diagnostic Intake`;
          newNotes = 'Specimen barcode scanned. Tamper seal verified intact. Centrifuged & sorted.';
        } else if (targetStage === 'analysis') {
          newCustodian = 'Dr. Angela Kariuki & Automated Molecular Analyzer';
          newLocation = `${selectedCountry.primaryHospital} Molecular Microbiology & PCR Bay`;
          newNotes = 'Sample loaded into automated analyzer. Reaction assays running.';
          if (!newResult) {
            newResult = 'Automated assay running (ETA: 35 minutes)';
          }
        } else if (targetStage === 'verified') {
          newCustodian = `Consultant Pathologist & ${selectedCountry.regulatoryBody} Central Health Registry`;
          newLocation = 'Electronic Health Record & Diagnostic Registry';
          newNotes = 'Pathologist digital review completed. Result validated and push-synced to patient EHR.';
          if (!newResult || newResult.includes('running') || newResult.includes('Processing')) {
            newResult = spec.priority === 'stat' ? 'POSITIVE for Target Pathogen • Clinician Alert Dispatched' : 'Normal Reference Value Validated';
            newFlag = spec.priority === 'stat' ? 'critical' : 'normal';
          }
        }

        const newLogEntry: CustodyHandoffLog = {
          timestamp: `Today, ${nowFormatted}`,
          stage: targetStage,
          stageName: stageConfig?.name || targetStage,
          custodian: newCustodian,
          role: 'Authorized Health Custodian',
          facility: newLocation,
          temperatureC: 4.2 + (Math.random() - 0.5) * 0.6,
          temperatureStatus: 'optimal',
          tamperSealStatus: 'intact',
          notes: newNotes,
          signatureHash: `sha256:${Math.random().toString(36).substring(2, 10)}${Math.random().toString(36).substring(2, 8)}`,
        };

        const updated = {
          ...spec,
          currentStage: targetStage,
          currentCustodian: newCustodian,
          currentLocation: newLocation,
          result: newResult,
          flag: newFlag,
          history: [...spec.history, newLogEntry],
        };

        // If this specimen is currently open in dossier modal, update it too
        if (selectedSpecimen && selectedSpecimen.id === specimenId) {
          setSelectedSpecimen(updated);
        }

        return updated;
      })
    );
  };

  // Handle Drop Event
  const handleDrop = (e: React.DragEvent, targetStage: CustodyStageId) => {
    e.preventDefault();
    const specimenId = e.dataTransfer.getData('text/plain') || draggedSpecimenId;
    if (specimenId) {
      moveSpecimenToStage(specimenId, targetStage);
    }
    setDraggedSpecimenId(null);
    setActiveDropStage(null);
  };

  // Advance to next stage helper for 1-click button
  const handleAdvanceNextStage = (spec: SpecimenCustodyRecord) => {
    const currentIndex = CUSTODY_STAGES.findIndex((s) => s.id === spec.currentStage);
    if (currentIndex < CUSTODY_STAGES.length - 1) {
      const nextStage = CUSTODY_STAGES[currentIndex + 1].id;
      moveSpecimenToStage(spec.id, nextStage);
    }
  };

  // Handle Add New Specimen
  const handleCreateSpecimen = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.patientName) return;

    const newId = `LAB-2026-${Math.floor(10000 + Math.random() * 90000)}`;
    const sealId = `SEAL-${selectedCountry.code}-${Math.floor(10000 + Math.random() * 90000)}`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newSpecimen: SpecimenCustodyRecord = {
      id: newId,
      patientName: newForm.patientName,
      patientId: `PAT-${selectedCountry.code}-${Math.floor(1000 + Math.random() * 9000)}`,
      patientAge: newForm.patientAge,
      testType: newForm.testType,
      specimenType: newForm.specimenType,
      priority: newForm.priority,
      collectionPoint: newForm.collectionPoint,
      currentStage: 'collection',
      tamperSealId: sealId,
      currentTemperatureC: 4.0,
      tempRequiredRange: '2°C – 8°C (Cold-chain required)',
      coldChainCompliant: true,
      collectedAt: `Today, ${nowTime}`,
      currentCustodian: 'Field Phlebotomist / Nurse',
      currentLocation: newForm.collectionPoint,
      result: null,
      flag: newForm.priority === 'stat' ? 'critical' : null,
      history: [
        {
          timestamp: `Today, ${nowTime}`,
          stage: 'collection',
          stageName: 'Sample Collection & Digital Accession',
          custodian: 'Field Phlebotomist / Nurse',
          role: 'Primary Field Phlebotomist',
          facility: newForm.collectionPoint,
          temperatureC: 4.0,
          temperatureStatus: 'optimal',
          tamperSealStatus: 'intact',
          notes: newForm.notes || 'Sample accessioned with biometric patient verification. Tamper seal locked.',
          signatureHash: `sha256:${Math.random().toString(36).substring(2, 12)}`,
        },
      ],
    };

    setSpecimens([newSpecimen, ...specimens]);
    setIsAddModalOpen(false);
    setNewForm({
      patientName: '',
      patientAge: 30,
      testType: 'GeneXpert MTB/RIF Sputum Assay',
      specimenType: 'Blood',
      priority: 'urgent',
      collectionPoint: `${selectedCountry.name} Community Health Outpost`,
      notes: '',
    });
  };

  // Filter specimens
  const filteredSpecimens = specimens.filter((spec) => {
    const matchesSearch =
      spec.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      spec.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      spec.testType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      spec.tamperSealId.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPriority = priorityFilter === 'all' || spec.priority === priorityFilter;
    const matchesType = specimenFilter === 'all' || spec.specimenType === specimenFilter;

    return matchesSearch && matchesPriority && matchesType;
  });

  // Export Manifest
  const handleExportManifest = (spec: SpecimenCustodyRecord) => {
    const manifestJson = JSON.stringify(spec, null, 2);
    const blob = new Blob([manifestJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chain-of-custody-${spec.id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setExportNotice(`Chain of custody audit manifest for ${spec.id} successfully exported.`);
    setTimeout(() => setExportNotice(null), 4000);
  };

  // Quick stats
  const totalSpecimens = specimens.length;
  const inTransitCount = specimens.filter((s) => s.currentStage === 'transit').length;
  const inAnalysisCount = specimens.filter((s) => s.currentStage === 'analysis').length;
  const verifiedCount = specimens.filter((s) => s.currentStage === 'verified').length;

  if (selectedSpecimen) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
            <button
              onClick={() => setSelectedSpecimen(null)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Chain of Custody Pipeline</span>
            </button>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-teal-300">
                Barcode: {selectedSpecimen.id}
              </span>
              <span
                className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full ${
                  selectedSpecimen.priority === 'stat'
                    ? 'bg-rose-500 text-white'
                    : 'bg-teal-500/20 text-teal-300'
                }`}
              >
                {selectedSpecimen.priority}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-3xl w-full shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#071A2B] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#00A88F]/20 border border-[#00A88F]/40 flex items-center justify-center text-[#00A88F]">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-teal-300 font-bold block">
                    Verified Chain of Custody Dossier
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold font-['Manrope']">
                    {selectedSpecimen.testType}
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Specimen Barcode: <strong className="font-mono text-white">{selectedSpecimen.id}</strong> • Tamper Seal: <strong className="font-mono text-amber-300">{selectedSpecimen.tamperSealId}</strong>
                  </p>
                </div>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-6 text-xs">
              {/* Patient & Specimen Info Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-[11px] text-slate-500 font-medium">Patient Name & ID</span>
                  <p className="font-bold text-slate-900 mt-0.5">{selectedSpecimen.patientName}</p>
                  <span className="font-mono text-[10px] text-slate-500">{selectedSpecimen.patientId}</span>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-[11px] text-slate-500 font-medium">Specimen Matrix</span>
                  <p className="font-bold text-slate-900 mt-0.5">{selectedSpecimen.specimenType}</p>
                  <span className="text-[10px] text-slate-500">Collected: {selectedSpecimen.collectedAt}</span>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-[11px] text-slate-500 font-medium">Cold-Chain Temperature</span>
                  <p className="font-bold text-emerald-700 font-mono mt-0.5 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5" />
                    <span>{selectedSpecimen.currentTemperatureC.toFixed(1)}°C (Compliant)</span>
                  </p>
                  <span className="text-[10px] text-slate-500">{selectedSpecimen.tempRequiredRange}</span>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                  <span className="text-[11px] text-slate-500 font-medium">Current Custody Stage</span>
                  <p className="font-bold text-slate-900 capitalize mt-0.5">
                    {CUSTODY_STAGES.find((s) => s.id === selectedSpecimen.currentStage)?.name}
                  </p>
                  <span className="text-[10px] text-[#00A88F] font-semibold">Active in LIMS</span>
                </div>
              </div>

              {/* Stage Progress Stepper */}
              <div className="p-4 bg-slate-900 text-white rounded-2xl space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Custody Transfer Workflow Progression
                </span>
                <div className="grid grid-cols-5 gap-2">
                  {CUSTODY_STAGES.map((s, idx) => {
                    const currentIdx = CUSTODY_STAGES.findIndex((st) => st.id === selectedSpecimen.currentStage);
                    const isPassed = idx < currentIdx;
                    const isCurrent = idx === currentIdx;
                    return (
                      <div
                        key={s.id}
                        className={`p-2 rounded-xl text-center transition ${
                          isCurrent
                            ? 'bg-[#00A88F] text-white font-bold ring-2 ring-[#00A88F]/50 shadow-md'
                            : isPassed
                            ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800'
                            : 'bg-slate-800/60 text-slate-500'
                        }`}
                      >
                        <div className="text-[10px] font-mono">Stage 0{idx + 1}</div>
                        <div className="text-[11px] truncate">{s.name}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cryptographic Ledger History */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Cryptographic Custody Transfer Log
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {selectedSpecimen.history.length} Verified Handoff Events
                  </span>
                </div>

                <div className="space-y-3">
                  {selectedSpecimen.history.map((entry, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-slate-50 rounded-2xl space-y-2 border border-slate-200/80"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-[#00A88F]/10 text-[#00A88F] flex items-center justify-center font-bold text-[10px]">
                            {idx + 1}
                          </span>
                          <span className="font-bold text-slate-900">{entry.stageName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-500 font-mono">
                            {entry.timestamp}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                            Seal Intact
                          </span>
                        </div>
                      </div>

                      <div className="text-slate-600 space-y-0.5 text-[11px] pl-7">
                        <p>
                          <strong>Custodian:</strong> {entry.custodian} ({entry.role})
                        </p>
                        <p>
                          <strong>Facility:</strong> {entry.facility}
                        </p>
                        {entry.notes && (
                          <p className="italic text-slate-700 bg-white p-2 rounded-lg border border-slate-200/80 mt-1">
                            "{entry.notes}"
                          </p>
                        )}
                        <p className="font-mono text-[9px] text-slate-400 mt-1 truncate">
                          Digital Seal Hash: {entry.signatureHash}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Controls */}
            <div className="bg-slate-50 p-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExportManifest(selectedSpecimen)}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold text-slate-700 flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" />
                  <span>Download Manifest (.json)</span>
                </button>

                <button
                  onClick={() => {
                    window.print();
                  }}
                  className="px-3.5 py-2 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl font-bold text-slate-700 flex items-center gap-1.5 transition active:scale-95 hidden sm:flex cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-600" />
                  <span>Print Receipt</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {selectedSpecimen.currentStage !== 'verified' ? (
                  <button
                    onClick={() => {
                      handleAdvanceNextStage(selectedSpecimen);
                    }}
                    className="px-4 py-2 bg-[#071A2B] hover:bg-slate-900 text-white rounded-xl font-bold flex items-center gap-1.5 transition active:scale-95 shadow-xs cursor-pointer"
                  >
                    <span>Advance to Next Custody Stage</span>
                    <ArrowRight className="w-3.5 h-3.5 text-teal-300" />
                  </button>
                ) : (
                  <div className="px-3 py-1.5 bg-emerald-100 text-emerald-800 font-bold rounded-xl flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Result Validated & Pushed to EHR</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isAddModalOpen) {
    return (
      <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
        <div className="max-w-xl mx-auto space-y-6">
          <div className="bg-slate-900/90 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between shadow-xl">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 text-teal-400" />
              <span>Back to Chain of Custody Pipeline</span>
            </button>
            <span className="text-xs font-bold text-teal-300 uppercase tracking-wider">
              Field Accession
            </span>
          </div>

          <div className="bg-white rounded-3xl w-full shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#071A2B] text-white p-6 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00A88F]/20 text-[#00A88F] flex items-center justify-center">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base font-['Manrope']">Accession New Field Specimen</h3>
                <p className="text-xs text-slate-300">Generate cryptographic tamper seal & enroll into chain of custody</p>
              </div>
            </div>

            <form onSubmit={handleCreateSpecimen} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                    Patient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newForm.patientName}
                    onChange={(e) => setNewForm({ ...newForm, patientName: e.target.value })}
                    placeholder="e.g. Grace Achieng"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#00A88F] focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                    Patient Age
                  </label>
                  <input
                    type="number"
                    value={newForm.patientAge}
                    onChange={(e) => setNewForm({ ...newForm, patientAge: parseInt(e.target.value) || 0 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#00A88F] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                    Specimen Matrix
                  </label>
                  <select
                    value={newForm.specimenType}
                    onChange={(e) => setNewForm({ ...newForm, specimenType: e.target.value as any })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#00A88F]"
                  >
                    <option value="Blood">Blood (Venous / Capillary)</option>
                    <option value="Sputum">Sputum (GeneXpert MTB)</option>
                    <option value="Urine">Urine</option>
                    <option value="Stool">Stool (Cary-Blair)</option>
                    <option value="Swab">Nasopharyngeal Swab</option>
                    <option value="Biopsy">Tissue Biopsy</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                    Clinical Priority
                  </label>
                  <select
                    value={newForm.priority}
                    onChange={(e) => setNewForm({ ...newForm, priority: e.target.value as any })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#00A88F]"
                  >
                    <option value="stat">STAT (Immediate Emergency Analysis)</option>
                    <option value="urgent">URGENT (Within 4 Hours)</option>
                    <option value="routine">Routine Surveillance</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  Diagnostic Test Protocol Requested
                </label>
                <input
                  type="text"
                  value={newForm.testType}
                  onChange={(e) => setNewForm({ ...newForm, testType: e.target.value })}
                  placeholder="e.g. GeneXpert MTB/RIF Sputum Assay, Malaria Pf-HRP2, Cholera PCR"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#00A88F] focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  Collection Outpost / Facility
                </label>
                <input
                  type="text"
                  value={newForm.collectionPoint}
                  onChange={(e) => setNewForm({ ...newForm, collectionPoint: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#00A88F] focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  Clinical Handoff Notes & Cold-Chain Observations
                </label>
                <textarea
                  rows={2}
                  value={newForm.notes}
                  onChange={(e) => setNewForm({ ...newForm, notes: e.target.value })}
                  placeholder="e.g. Transport in ice-pack container at 4°C. Patient on 2nd-line antibiotic trial."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#00A88F] focus:bg-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#00A88F] hover:bg-[#008f7a] text-white rounded-xl font-bold shadow-md transition active:scale-95 cursor-pointer"
                >
                  Enroll in Chain of Custody
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & KPI Ribbon */}
      <div className="bg-gradient-to-r from-slate-900 via-[#071A2B] to-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                End-to-End Diagnostic Specimen Surveillance & Biohazard Grid
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-['Manrope']">
              Lab Specimen Chain of Custody Pipeline
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Drag-and-drop specimens across custody stages to transfer custodial responsibility from rural sampling posts, cold-chain drone flights, and central reception through automated PCR analysis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2.5 bg-gradient-to-r from-[#00A88F] to-emerald-600 hover:from-[#008f7a] hover:to-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Accession New Specimen</span>
            </button>

            <button
              onClick={() => setSpecimens(INITIAL_SPECIMENS)}
              className="px-3.5 py-2.5 bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition"
              title="Reset specimen pipeline to initial demo records"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Stages</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Micro-Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-800/80 text-xs">
          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px]">Total Active Specimens</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono text-white">{totalSpecimens}</span>
              <span className="text-[10px] text-cyan-400">100% Barcode verified</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px] flex items-center gap-1">
              <Truck className="w-3 h-3 text-sky-400" /> In Cold-Chain Transit
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono text-sky-300">{inTransitCount}</span>
              <span className="text-[10px] text-emerald-400 font-medium">Telemetry: 2°C – 8°C OK</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px] flex items-center gap-1">
              <Cpu className="w-3 h-3 text-purple-400" /> Active PCR / GeneXpert
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono text-purple-300">{inAnalysisCount}</span>
              <span className="text-[10px] text-purple-200">Multiplex assays</span>
            </div>
          </div>

          <div className="bg-slate-800/50 p-3 rounded-xl border border-slate-700/60">
            <span className="text-slate-400 font-medium text-[11px] flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Validated Results Today
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono text-emerald-300">{verifiedCount}</span>
              <span className="text-[10px] text-slate-300">Pushed to EHR</span>
            </div>
          </div>
        </div>
      </div>

      {/* Export notification snackbar */}
      {exportNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl text-xs text-emerald-900 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{exportNotice}</span>
          </div>
          <button onClick={() => setExportNotice(null)} className="text-emerald-700 hover:text-emerald-900 font-bold">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search specimen ID (LAB-...), patient name, test type, or tamper seal..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A88F] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Priority filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <span className="text-[10px] font-bold uppercase text-slate-500 px-1.5">Priority:</span>
            {(['all', 'stat', 'urgent', 'routine'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPriorityFilter(p)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase transition ${
                  priorityFilter === p
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Specimen type selector */}
          <select
            value={specimenFilter}
            onChange={(e) => setSpecimenFilter(e.target.value)}
            className="px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#00A88F]"
          >
            <option value="all">All Specimen Types</option>
            <option value="Blood">Blood (EDTA/Serum)</option>
            <option value="Sputum">Sputum</option>
            <option value="Urine">Urine</option>
            <option value="Stool">Stool (Cary-Blair)</option>
            <option value="Swab">Swab</option>
          </select>

          <span className="text-slate-400 text-[11px] font-medium hidden lg:inline">
            Showing {filteredSpecimens.length} of {specimens.length}
          </span>
        </div>
      </div>

      {/* DRAG AND DROP CHAIN OF CUSTODY BOARD (5 STAGES) */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {CUSTODY_STAGES.map((stage, colIndex) => {
          const StageIcon = stage.icon;
          const stageSpecimens = filteredSpecimens.filter((s) => s.currentStage === stage.id);
          const isDropTarget = activeDropStage === stage.id;

          return (
            <div
              key={stage.id}
              onDragOver={(e) => handleDragOver(e, stage.id)}
              onDrop={(e) => handleDrop(e, stage.id)}
              className={`flex flex-col rounded-2xl border-2 transition-all duration-200 min-h-[520px] bg-slate-50/70 ${
                isDropTarget
                  ? 'border-[#00A88F] bg-teal-50/60 shadow-lg scale-[1.01]'
                  : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              {/* Column Header */}
              <div className="p-3.5 border-b border-slate-200/80 bg-white rounded-t-2xl space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className={`p-1.5 rounded-lg ${stage.bgLight} border ${stage.borderColor} text-slate-800`}>
                      <StageIcon className="w-4 h-4" />
                    </div>
                    <h3 className="font-extrabold text-xs text-slate-900 tracking-tight font-['Manrope']">
                      {stage.shortTitle}
                    </h3>
                  </div>

                  <span
                    className={`font-mono text-xs font-black px-2 py-0.5 rounded-full border ${stage.badgeColor}`}
                  >
                    {stageSpecimens.length}
                  </span>
                </div>

                <p className="text-[10px] text-slate-500 leading-tight">{stage.description}</p>

                {/* Drop Cue Indicator */}
                {isDropTarget && (
                  <div className="p-1 bg-[#00A88F] text-white rounded text-[10px] font-bold text-center animate-pulse">
                    Drop to Transfer Custody Here ↓
                  </div>
                )}
              </div>

              {/* Column Body / Drop Zone */}
              <div className="p-2.5 flex-1 space-y-2.5 overflow-y-auto max-h-[640px]">
                {stageSpecimens.length === 0 ? (
                  <div className="h-44 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center p-4 text-center text-slate-400 space-y-1">
                    <GripVertical className="w-5 h-5 text-slate-300" />
                    <span className="text-[11px] font-medium">No specimens in {stage.shortTitle.toLowerCase()}</span>
                    <span className="text-[10px] text-slate-400">Drag a specimen card here to advance custody</span>
                  </div>
                ) : (
                  stageSpecimens.map((specimen) => {
                    const isBeingDragged = draggedSpecimenId === specimen.id;
                    const isStat = specimen.priority === 'stat';

                    return (
                      <div
                        key={specimen.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, specimen.id)}
                        onDragEnd={handleDragEnd}
                        onClick={() => setSelectedSpecimen(specimen)}
                        className={`bg-white rounded-xl border p-3.5 shadow-2xs hover:shadow-md transition-all cursor-grab active:cursor-grabbing space-y-2.5 select-none relative group ${
                          isStat
                            ? 'border-rose-300 bg-rose-50/20'
                            : specimen.priority === 'urgent'
                            ? 'border-amber-300 bg-amber-50/10'
                            : 'border-slate-200'
                        } ${isBeingDragged ? 'opacity-40 scale-95' : 'opacity-100'}`}
                      >
                        {/* Card Top: ID & Priority Badges */}
                        <div className="flex items-center justify-between gap-1 text-[10px]">
                          <div className="flex items-center gap-1.5">
                            <GripVertical className="w-3 h-3 text-slate-400 group-hover:text-slate-600 shrink-0" />
                            <span className="font-mono font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                              {specimen.id}
                            </span>
                          </div>

                          <span
                            className={`font-black uppercase px-2 py-0.5 rounded text-[9px] ${
                              isStat
                                ? 'bg-rose-600 text-white animate-pulse'
                                : specimen.priority === 'urgent'
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {specimen.priority}
                          </span>
                        </div>

                        {/* Patient & Test Type */}
                        <div>
                          <h4 className="font-bold text-slate-900 text-xs truncate">{specimen.patientName}</h4>
                          <p className="text-[11px] text-slate-600 font-medium line-clamp-1 mt-0.5">
                            {specimen.testType}
                          </p>
                        </div>

                        {/* Specimen & Telemetry Pill */}
                        <div className="flex items-center justify-between text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                          <span className="font-medium bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                            {specimen.specimenType}
                          </span>

                          <span className="flex items-center gap-1 font-mono font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            <Thermometer className="w-2.5 h-2.5 text-emerald-600" />
                            <span>{specimen.currentTemperatureC.toFixed(1)}°C</span>
                          </span>
                        </div>

                        {/* Current Custodian */}
                        <div className="text-[10px] text-slate-500 space-y-0.5">
                          <div className="flex items-center gap-1 truncate">
                            <User className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{specimen.currentCustodian}</span>
                          </div>
                          <div className="flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{specimen.currentLocation}</span>
                          </div>
                        </div>

                        {/* Result Snippet if present */}
                        {specimen.result && (
                          <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-[10px]">
                            <span className="font-bold text-slate-700 block">Current Result / Assay:</span>
                            <span
                              className={`font-semibold line-clamp-2 ${
                                specimen.flag === 'critical' ? 'text-rose-700' : 'text-slate-800'
                              }`}
                            >
                              {specimen.result}
                            </span>
                          </div>
                        )}

                        {/* Quick 1-Click Action Bar */}
                        <div className="flex items-center justify-between pt-1 gap-1 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSpecimen(specimen);
                            }}
                            className="text-[10px] font-bold text-slate-600 hover:text-slate-900 flex items-center gap-0.5"
                          >
                            <FileText className="w-3 h-3 text-[#00A88F]" />
                            <span>Audit Trail ({specimen.history.length})</span>
                          </button>

                          {colIndex < CUSTODY_STAGES.length - 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAdvanceNextStage(specimen);
                              }}
                              className="px-2 py-1 bg-slate-900 hover:bg-[#00A88F] text-white rounded text-[10px] font-bold flex items-center gap-0.5 transition active:scale-95 shadow-2xs"
                              title={`Advance to ${CUSTODY_STAGES[colIndex + 1].shortTitle}`}
                            >
                              <span>Next</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};
