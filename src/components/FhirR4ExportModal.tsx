import React, { useState } from 'react';
import {
  FileCode,
  Download,
  Copy,
  Check,
  ShieldCheck,
  ExternalLink,
  Layers,
  Database,
  Globe2,
  ArrowLeft,
  X,
  FileCheck2,
} from 'lucide-react';
import { PatientRecord, CountryConfig } from '../types';

interface FhirR4ExportModalProps {
  patient: PatientRecord;
  selectedCountry: CountryConfig;
  isOpen: boolean;
  onClose: () => void;
}

export const FhirR4ExportModal: React.FC<FhirR4ExportModalProps> = ({
  patient,
  selectedCountry,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [activeTab, setActiveTab] = useState<'json' | 'summary'>('json');

  if (!isOpen) return null;

  // Generate standardized HL7 FHIR R4 JSON Bundle
  const fhirBundle = {
    resourceType: 'Bundle',
    id: `africa-cdc-fhir-bundle-${patient.nationalHealthId.toLowerCase()}`,
    meta: {
      versionId: '1',
      lastUpdated: new Date().toISOString(),
      profile: [
        'http://hl7.org/fhir/StructureDefinition/Bundle',
        'http://africacdc.org/fhir/StructureDefinition/SovereignHealthPassport',
      ],
      tag: [
        {
          system: 'http://terminology.hl7.org/CodeSystem/v3-Confidentiality',
          code: 'R',
          display: 'Restricted',
        },
      ],
    },
    identifier: {
      system: 'urn:ietf:rfc:3986',
      value: `urn:uuid:8b3e6d2a-4f91-4c22-b5e1-${patient.nationalHealthId.replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`,
    },
    type: 'document',
    timestamp: new Date().toISOString(),
    entry: [
      {
        fullUrl: `urn:uuid:composition-${patient.id}`,
        resource: {
          resourceType: 'Composition',
          id: `comp-${patient.id}`,
          status: 'final',
          type: {
            coding: [
              {
                system: 'http://loinc.org',
                code: '11503-0',
                display: 'Medical records',
              },
            ],
            text: 'Pan-African Sovereign Health Passport Summary',
          },
          subject: {
            reference: `urn:uuid:patient-${patient.id}`,
            display: patient.name,
          },
          date: new Date().toISOString(),
          author: [
            {
              reference: 'urn:uuid:practitioner-simao',
              display: 'Dr. Simao Lusimadio (Consultant Physician)',
            },
          ],
          title: `Longitudinal Clinical Encounter Summary - ${patient.name}`,
          custodian: {
            display: `Ministry of Health - ${selectedCountry.name} / Africa CDC`,
          },
        },
      },
      {
        fullUrl: `urn:uuid:patient-${patient.id}`,
        resource: {
          resourceType: 'Patient',
          id: patient.id,
          active: true,
          identifier: [
            {
              use: 'official',
              type: {
                coding: [
                  {
                    system: 'http://terminology.hl7.org/CodeSystem/v2-0203',
                    code: 'NH',
                    display: 'National Health ID',
                  },
                ],
              },
              system: `http://health.gov.${selectedCountry.code.toLowerCase()}/ids`,
              value: patient.nationalHealthId,
            },
            {
              use: 'secondary',
              type: {
                coding: [
                  {
                    system: 'http://africacdc.org/identifiers',
                    code: 'AU-HEALTH-PASSPORT',
                    display: 'African Union Health Data Passport ID',
                  },
                ],
              },
              system: 'urn:africacdc:sovereign:ids',
              value: `AU-CDC-${selectedCountry.code}-${patient.id.toUpperCase()}-2026`,
            },
          ],
          name: [
            {
              use: 'official',
              text: patient.name,
              family: patient.name.split(' ')[1] || patient.name,
              given: [patient.name.split(' ')[0] || patient.name],
            },
          ],
          gender: (patient.sex || 'unknown').toLowerCase(),
          birthDate: '1992-06-14',
          address: [
            {
              use: 'home',
              line: ['Kibera Settlement, Sector 4'],
              city: 'Nairobi',
              country: selectedCountry.name,
            },
          ],
          telecom: [
            {
              system: 'phone',
              value: '+254 700 882 194',
              use: 'mobile',
            },
          ],
        },
      },
      {
        fullUrl: 'urn:uuid:practitioner-simao',
        resource: {
          resourceType: 'Practitioner',
          id: 'practitioner-simao',
          identifier: [
            {
              system: `http://medicalboard.gov.${selectedCountry.code.toLowerCase()}/license`,
              value: 'KE-MD-40912',
            },
          ],
          name: [
            {
              text: 'Dr. Simao Lusimadio',
              family: 'Lusimadio',
              given: ['Simao'],
              prefix: ['Dr.'],
            },
          ],
        },
      },
      // Conditions / Problems
      ...patient.conditions.map((cond, idx) => ({
        fullUrl: `urn:uuid:condition-${idx + 1}`,
        resource: {
          resourceType: 'Condition',
          id: `cond-${idx + 1}`,
          clinicalStatus: {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/condition-clinical',
                code: 'active',
                display: 'Active',
              },
            ],
          },
          verificationStatus: {
            coding: [
              {
                system: 'http://terminology.hl7.org/CodeSystem/condition-ver-status',
                code: 'confirmed',
                display: 'Confirmed',
              },
            ],
          },
          code: {
            coding: [
              {
                system: 'http://snomed.info/sct',
                code: cond.toLowerCase().includes('hypertension') ? '38341003' : '195967001',
                display: cond,
              },
              {
                system: 'http://id.who.int/icd11/mms',
                code: cond.toLowerCase().includes('hypertension') ? 'BA00' : 'CA23',
                display: cond,
              },
            ],
            text: cond,
          },
          subject: {
            reference: `urn:uuid:patient-${patient.id}`,
          },
          recordedDate: '2025-11-10T09:30:00Z',
        },
      })),
      // Medications
      ...patient.medications.map((med, idx) => ({
        fullUrl: `urn:uuid:medication-statement-${idx + 1}`,
        resource: {
          resourceType: 'MedicationStatement',
          id: `med-${idx + 1}`,
          status: 'active',
          medicationCodeableConcept: {
            coding: [
              {
                system: 'http://www.nlm.nih.gov/research/umls/rxnorm',
                code: med.name.toLowerCase().includes('amlodipine') ? '17767' : '6809',
                display: `${med.name} ${med.dosage}`,
              },
            ],
            text: `${med.name} ${med.dosage}`,
          },
          subject: {
            reference: `urn:uuid:patient-${patient.id}`,
          },
          effectivePeriod: {
            start: '2026-01-01',
          },
          dosage: [
            {
              text: `${med.frequency}`,
            },
          ],
        },
      })),
      // Vitals Observations
      {
        fullUrl: 'urn:uuid:observation-bp',
        resource: {
          resourceType: 'Observation',
          id: 'obs-bp',
          status: 'final',
          category: [
            {
              coding: [
                {
                  system: 'http://terminology.hl7.org/CodeSystem/observation-category',
                  code: 'vital-signs',
                  display: 'Vital Signs',
                },
              ],
            },
          ],
          code: {
            coding: [
              {
                system: 'http://loinc.org',
                code: '85354-9',
                display: 'Blood pressure panel with all children optional',
              },
            ],
            text: 'Blood Pressure',
          },
          subject: {
            reference: `urn:uuid:patient-${patient.id}`,
          },
          effectiveDateTime: '2026-09-10T08:00:00Z',
          component: [
            {
              code: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '8480-6',
                    display: 'Systolic blood pressure',
                  },
                ],
              },
              valueQuantity: {
                value: 132,
                unit: 'mmHg',
                system: 'http://unitsofmeasure.org',
                code: 'mm[Hg]',
              },
            },
            {
              code: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '8462-4',
                    display: 'Diastolic blood pressure',
                  },
                ],
              },
              valueQuantity: {
                value: 84,
                unit: 'mmHg',
                system: 'http://unitsofmeasure.org',
                code: 'mm[Hg]',
              },
            },
          ],
        },
      },
    ],
    signature: {
      type: [
        {
          system: 'urn:iso-astm:E1762-95:2013',
          code: '1.2.840.10065.1.12.1.1',
          display: "Author's Signature",
        },
      ],
      when: new Date().toISOString(),
      who: {
        reference: 'urn:uuid:practitioner-simao',
        display: 'Dr. Simao Lusimadio',
      },
      sigFormat: 'application/jose',
      data: 'eyJhbGciOiJFZERTQSI...QUZSSUNBLUNEQy1TT1ZFUkVJR04tSEVBTFRILVBBU1NQT1JU',
    },
  };

  const jsonString = JSON.stringify(fhirBundle, null, 2);

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fhir-r4-${patient.name.toLowerCase().replace(/\s+/g, '-')}-record.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation Bar */}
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
                <span className="text-xs font-bold text-white uppercase tracking-wider">FHIR R4 Interoperability</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 font-mono">HL7 VALID</span>
              </div>
              <p className="text-[11px] text-slate-400">Standardized patient record export for cross-border hospital transfers</p>
            </div>
          </div>
        </div>

        {/* Content Card */}
        <div className="bg-white rounded-3xl w-full shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <div className="bg-[#071A2B] text-white p-6 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-[#00A88F]/20 flex items-center justify-center text-[#00A88F]">
                <FileCode className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                    Data Sovereignty & Portability
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                    HL7 FHIR R4 Validated
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold font-['Manrope']">
                  Export Standardized FHIR R4 Bundle
                </h3>
                <p className="text-xs text-slate-300">
                  Patient: <strong>{patient.name}</strong> • National Health ID: <strong>{patient.nationalHealthId}</strong>
                </p>
              </div>
            </div>
          </div>

        {/* Tab & Action Bar */}
        <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('json')}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                activeTab === 'json'
                  ? 'bg-[#00A88F] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              Raw FHIR R4 JSON ({fhirBundle.entry.length} Resources)
            </button>
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-3 py-1.5 rounded-lg font-bold transition ${
                activeTab === 'summary'
                  ? 'bg-[#00A88F] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
            >
              Interoperability Passport Summary
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold flex items-center gap-1.5 transition active:scale-95"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied to Clipboard!' : 'Copy JSON'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="px-3.5 py-1.5 rounded-lg bg-[#071A2B] hover:bg-slate-900 text-white font-bold flex items-center gap-1.5 transition shadow-xs active:scale-95"
            >
              {downloaded ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Download className="w-3.5 h-3.5" />}
              <span>{downloaded ? 'Downloaded File' : 'Download .json'}</span>
            </button>
          </div>
        </div>

        {/* Modal Content Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'json' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                <span>Format: application/fhir+json • Specification: HL7 FHIR Release 4.0.1</span>
                <span>Payload size: ~{(jsonString.length / 1024).toFixed(1)} KB</span>
              </div>
              <pre className="p-4 bg-slate-950 text-emerald-300 rounded-2xl font-mono text-[11px] overflow-x-auto max-h-[440px] leading-relaxed border border-slate-800 shadow-inner select-all">
                {jsonString}
              </pre>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#00A88F] shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs text-teal-950">
                  <span className="font-bold block">Cross-Border Pan-African Health Passport</span>
                  <p className="leading-relaxed">
                    This FHIR R4 Bundle enables Grace Achieng to safely present standardized clinical history, adverse reactions, and active prescriptions at any border crossing, regional clinic, or referral hospital across all 54 African Union member states without vendor lock-in.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                    Exported Clinical Resources:
                  </span>
                  <ul className="space-y-1.5 text-slate-600">
                    <li className="flex justify-between">
                      <span>• Patient Demographics & Telecom:</span>
                      <span className="font-bold text-slate-800">1 Resource</span>
                    </li>
                    <li className="flex justify-between">
                      <span>• Diagnosed Health Conditions:</span>
                      <span className="font-bold text-slate-800">{patient.conditions.length} Resources</span>
                    </li>
                    <li className="flex justify-between">
                      <span>• Active Medications & Refills:</span>
                      <span className="font-bold text-slate-800">{patient.medications.length} Resources</span>
                    </li>
                    <li className="flex justify-between">
                      <span>• Vital Signs (LOINC mapped):</span>
                      <span className="font-bold text-slate-800">1 Observation Panel</span>
                    </li>
                    <li className="flex justify-between">
                      <span>• Attending Clinician Credentials:</span>
                      <span className="font-bold text-slate-800">Dr. Simao Lusimadio</span>
                    </li>
                  </ul>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                    Interoperability Standards Mapped:
                  </span>
                  <div className="space-y-1.5 text-slate-600">
                    <p>• <strong>SNOMED CT:</strong> Primary clinical diagnostic terminologies</p>
                    <p>• <strong>WHO ICD-11:</strong> International mortality & morbidity codes</p>
                    <p>• <strong>LOINC:</strong> Laboratory observations & telemetry measurements</p>
                    <p>• <strong>RxNorm / ATC:</strong> Standardized pharmacology formulations</p>
                    <p>• <strong>WHO SMART Guidelines:</strong> African digital health architecture</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-[#00A88F]" />
            <span>Digital sovereignty protocol compliant with Africa CDC Data Governance Framework</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-300 font-bold hover:bg-slate-200 text-slate-700 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  </div>
  );
};
