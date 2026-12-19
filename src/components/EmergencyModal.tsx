import React, { useState } from 'react';
import {
  ArrowLeft,
  AlertTriangle,
  PhoneCall,
  MapPin,
  QrCode,
  ShieldCheck,
  Send,
  Navigation,
  CheckCircle2,
  Clock,
  HeartPulse,
  Truck,
  Building2,
  Users,
} from 'lucide-react';
import { CountryConfig, PatientRecord } from '../types';
import { DEFAULT_PATIENT } from '../data/mockData';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCountry: CountryConfig;
  patient?: PatientRecord;
  currentPatient?: PatientRecord;
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({
  isOpen,
  onClose,
  selectedCountry,
  patient: propPatient,
  currentPatient,
}) => {
  const patient = propPatient || currentPatient || DEFAULT_PATIENT;
  if (!isOpen) return null;

  const [activeTab, setActiveTab] = useState<'options' | 'ambulance' | 'facilities' | 'qr'>('options');
  const [ambulanceDispatched, setAmbulanceDispatched] = useState(false);
  const [notifiedContact, setNotifiedContact] = useState(false);

  const emergencyFacilities = [
    {
      name: selectedCountry.primaryHospital,
      distance: '3.4 km',
      travelTime: '12 mins',
      emergencyBeds: 'Available (4 ICU beds)',
      phone: selectedCountry.emergencyNumber,
      status: 'Open 24/7 • Trauma Level 1',
    },
    {
      name: 'St. Teresa Mission Emergency Hospital',
      distance: '5.1 km',
      travelTime: '18 mins',
      emergencyBeds: 'Available',
      phone: '+254 700 123 456',
      status: 'Open 24/7 • Acute Surgical',
    },
    {
      name: 'District Community Emergency Centre',
      distance: '1.8 km',
      travelTime: '6 mins',
      emergencyBeds: 'Triage Open',
      phone: '+254 700 654 321',
      status: 'Open 24/7 • Stabilization Post',
    },
  ];

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] bg-slate-900/40 py-6 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-200">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Webpage Header */}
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
                <span className="text-xs font-bold text-white uppercase tracking-wider">Emergency Response Grid</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 font-mono font-bold">
                  {selectedCountry.code} DISPATCH
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Immediate clinical dispatch, rapid trauma coordination & ambulance telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-rose-950/80 px-3.5 py-1.5 rounded-xl shadow-inner">
            <PhoneCall className="w-4 h-4 text-rose-400 animate-bounce" />
            <span className="text-xs text-rose-200">Emergency Line:</span>
            <strong className="text-sm font-black text-white">{selectedCountry.emergencyNumber}</strong>
            <a
              href={`tel:${selectedCountry.emergencyNumber.split('/')[0].trim()}`}
              className="ml-2 px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-bold text-xs shadow-sm transition active:scale-95 cursor-pointer"
            >
              Direct Dial
            </a>
          </div>
        </div>

        {/* Webpage Content Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
          {/* Sub Navigation Strip */}
          <div className="flex flex-wrap items-center gap-2 pb-2">
            <button
              onClick={() => setActiveTab('options')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'options'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Response Options
            </button>
            <button
              onClick={() => setActiveTab('ambulance')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'ambulance'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Ambulance Dispatch
            </button>
            <button
              onClick={() => setActiveTab('facilities')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'facilities'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Trauma Facilities
            </button>
            <button
              onClick={() => setActiveTab('qr')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === 'qr'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Paramedic Medical Pass
            </button>
          </div>

          {activeTab === 'options' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 font-['Manrope']">
                  Urgent Clinical Response Modules
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Select the required intervention level to immediately alert the nearest healthcare grid
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Ambulance */}
                <button
                  onClick={() => setActiveTab('ambulance')}
                  className="p-5 rounded-2xl bg-rose-50/70 hover:bg-rose-100/80 text-left transition flex flex-col justify-between h-44 group cursor-pointer shadow-xs hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-md">
                      <Truck className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-bold bg-rose-600 text-white px-2 py-0.5 rounded-full">
                      Priority 1
                    </span>
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm group-hover:text-rose-700 transition">
                      Dispatch Ambulance
                    </h5>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Transmit live GPS & patient vitals to emergency dispatch
                    </p>
                  </div>
                </button>

                {/* 2. Emergency Facility */}
                <button
                  onClick={() => setActiveTab('facilities')}
                  className="p-5 rounded-2xl bg-slate-50 hover:bg-teal-50/60 text-left transition flex flex-col justify-between h-44 group cursor-pointer shadow-xs hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-[#00A88F] text-white flex items-center justify-center shadow-md">
                      <Building2 className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-bold bg-[#00A88F] text-white px-2 py-0.5 rounded-full">
                      Trauma
                    </span>
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm group-hover:text-[#00A88F] transition">
                      Trauma Facility
                    </h5>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Nearest open trauma wards & live bed capacities
                    </p>
                  </div>
                </button>

                {/* 3. Emergency Contact */}
                <button
                  onClick={() => setNotifiedContact(true)}
                  className="p-5 rounded-2xl bg-slate-50 hover:bg-amber-50/60 text-left transition flex flex-col justify-between h-44 group cursor-pointer shadow-xs hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-md">
                      <PhoneCall className="w-6 h-6" />
                    </div>
                    {notifiedContact && (
                      <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                        Alert Sent
                      </span>
                    )}
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm group-hover:text-amber-700 transition">
                      Notify Next of Kin
                    </h5>
                    <p className="text-[11px] text-slate-600 mt-1">
                      {patient.emergencyContact.name} ({patient.emergencyContact.relationship})
                    </p>
                  </div>
                </button>

                {/* 4. Share Medical Info */}
                <button
                  onClick={() => setActiveTab('qr')}
                  className="p-5 rounded-2xl bg-slate-50 hover:bg-indigo-50/60 text-left transition flex flex-col justify-between h-44 group cursor-pointer shadow-xs hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                      <HeartPulse className="w-6 h-6" />
                    </div>
                    <QrCode className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div>
                    <h5 className="font-bold text-slate-900 text-sm group-hover:text-indigo-700 transition">
                      Paramedic Pass
                    </h5>
                    <p className="text-[11px] text-slate-600 mt-1">
                      Blood type, allergies & active medications
                    </p>
                  </div>
                </button>
              </div>

              {notifiedContact && (
                <div className="p-4 bg-emerald-50 rounded-2xl text-xs text-emerald-900 flex items-center gap-3 shadow-xs">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>
                    Emergency SMS with authenticated GPS coordinates dispatched to {patient.emergencyContact.name} ({patient.emergencyContact.phone}).
                  </span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'ambulance' && (
            <div className="space-y-6">
              <div className="bg-rose-50/70 p-6 rounded-3xl space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 text-rose-900 font-bold text-base">
                    <Navigation className="w-5 h-5 text-rose-600 animate-spin" />
                    <span>GPS Incident Telemetry Transmitted</span>
                  </div>
                  <span className="text-xs font-mono font-bold bg-rose-200/80 text-rose-900 px-2.5 py-1 rounded-lg">
                    GRID LATENCY: 9ms
                  </span>
                </div>

                <p className="text-xs text-slate-700">
                  Current incident location: <strong>{patient.location}</strong>
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-white rounded-2xl shadow-xs text-xs">
                  <div>
                    <span className="text-slate-500 block text-[11px]">Patient:</span>
                    <span className="font-bold text-slate-900">{patient.name} (34 F)</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Known Allergies:</span>
                    <span className="font-bold text-rose-600">{patient.allergies.join(', ')}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[11px]">Blood Type:</span>
                    <span className="font-bold text-slate-900">{patient.bloodType}</span>
                  </div>
                </div>

                {!ambulanceDispatched ? (
                  <button
                    onClick={() => setAmbulanceDispatched(true)}
                    className="w-full py-4 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <AlertTriangle className="w-5 h-5" />
                    <span>CONFIRM IMMEDIATE AMBULANCE DISPATCH</span>
                  </button>
                ) : (
                  <div className="p-4 bg-emerald-600 text-white rounded-2xl text-center space-y-1 shadow-md">
                    <div className="flex items-center justify-center gap-2 font-bold text-base">
                      <CheckCircle2 className="w-5 h-5 text-emerald-200" />
                      <span>Ambulance Dispatched (Unit KE-AMB-09)</span>
                    </div>
                    <p className="text-xs text-emerald-100">
                      Estimated arrival time: <strong>8 to 11 minutes</strong>. Paramedic telemetry sync active. Stay on the line.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'facilities' && (
            <div className="space-y-4">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Nearest 24/7 Emergency & Trauma Centers
              </h5>

              <div className="space-y-3">
                {emergencyFacilities.map((facility, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-teal-50/40 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h6 className="font-bold text-slate-900 text-sm">{facility.name}</h6>
                        <span className="text-[10px] bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full">
                          {facility.travelTime} ({facility.distance})
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{facility.status}</p>
                      <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">{facility.emergencyBeds}</p>
                    </div>

                    <a
                      href={`tel:${facility.phone}`}
                      className="px-4 py-2 bg-[#071A2B] hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition shrink-0 text-center cursor-pointer shadow-sm"
                    >
                      Call Emergency Ward
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'qr' && (
            <div className="space-y-6">
              <div className="bg-slate-50 p-6 rounded-3xl max-w-lg mx-auto space-y-4 text-center shadow-sm">
                <div className="w-40 h-40 mx-auto bg-white p-3 rounded-2xl flex flex-col items-center justify-center shadow-inner">
                  {/* Visual QR Code placeholder */}
                  <div className="w-full h-full grid grid-cols-6 gap-1 bg-slate-100 p-2 rounded-xl">
                    {Array.from({ length: 36 }).map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-xs ${
                          (i % 2 === 0 && i % 3 === 0) || i === 0 || i === 5 || i === 30 || i === 35
                            ? 'bg-slate-950'
                            : 'bg-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <h6 className="font-black text-slate-900 text-base">
                    {patient.name} • {patient.nationalHealthId}
                  </h6>
                  <p className="text-xs text-slate-600 mt-1">
                    Scan for authenticated emergency responder bypass & FHIR R4 clinical summary
                  </p>
                </div>

                <div className="text-left text-xs bg-white p-4 rounded-xl space-y-1.5 shadow-2xs">
                  <p><strong>Blood Type:</strong> {patient.bloodType}</p>
                  <p className="text-rose-700"><strong>Severe Allergies:</strong> {patient.allergies.join(', ')}</p>
                  <p><strong>Primary Condition:</strong> {patient.conditions[0]}</p>
                  <p><strong>Active Meds:</strong> {patient.medications.map(m => m.name).join(', ')}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
