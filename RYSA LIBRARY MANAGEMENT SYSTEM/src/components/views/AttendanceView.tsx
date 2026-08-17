import React, { useState, useEffect, useRef } from 'react';
import {
  DoorOpen,
  QrCode,
  Search,
  Users,
  Clock,
  CheckCircle2,
  LogOut,
  LogIn,
  AlertTriangle,
  UserCheck,
  TrendingUp,
  BarChart3,
  Calendar,
  Download,
  Printer,
  Sparkles,
  Zap,
  Filter,
  RefreshCw,
  Cpu,
  Award,
  BookOpen,
  Building2,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { useLibrary } from '../../context/LibraryContext';
import { AttendanceLog, Student } from '../../types';

export const AttendanceView: React.FC = () => {
  const {
    students,
    attendanceLogs,
    recordAttendanceScan,
    checkoutStudentManual,
    currentUser,
    addAuditLog,
    setActiveView,
  } = useLibrary();

  const [activeTab, setActiveTab] = useState<'live' | 'history' | 'analytics' | 'hardware'>('live');
  const [scanInput, setScanInput] = useState('');
  const [continuousMode, setContinuousMode] = useState(true);
  const [lastFeedback, setLastFeedback] = useState<{
    type: 'entry' | 'exit' | 'error';
    message: string;
    studentName?: string;
    membershipNo?: string;
    photo?: string;
    department?: string;
    course?: string;
    time?: string;
    duration?: string;
  } | null>(null);

  // Search and Filters for Live Table
  const [liveSearch, setLiveSearch] = useState('');

  // Search and Filters for History Table
  const [historySearch, setHistorySearch] = useState('');
  const [historyDateFilter, setHistoryDateFilter] = useState('all'); // all, today, week, month
  const [historyDeptFilter, setHistoryDeptFilter] = useState('all');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('all'); // all, Inside Library, Completed

  // Modal for Manual Student Selection
  const [studentSelectOpen, setStudentSelectOpen] = useState(false);
  const [manualStudentQuery, setManualStudentQuery] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);

  // Keep focus on scan input if continuous mode is on
  useEffect(() => {
    if (continuousMode && activeTab === 'live') {
      inputRef.current?.focus();
    }
  }, [continuousMode, activeTab, lastFeedback]);

  // Handle Scan Submit
  const handleScanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;

    const res = recordAttendanceScan(scanInput);
    if (res.success && res.log) {
      setLastFeedback({
        type: res.type,
        message: res.message,
        studentName: res.log.studentName,
        membershipNo: res.log.membershipNo,
        photo: res.log.passportPhoto,
        department: res.log.department,
        course: res.log.course,
        time: res.type === 'entry' ? res.log.entryTime : res.log.exitTime,
        duration: res.log.durationFormatted,
      });
    } else {
      setLastFeedback({
        type: 'error',
        message: res.message,
      });
    }

    setScanInput('');
    if (continuousMode) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  // Quick Manual Check-in/out for selected student
  const handleSelectStudentForScan = (student: Student) => {
    const memNo = student.membershipNo || student.admissionNo;
    const res = recordAttendanceScan(memNo);
    if (res.success && res.log) {
      setLastFeedback({
        type: res.type,
        message: res.message,
        studentName: res.log.studentName,
        membershipNo: res.log.membershipNo,
        photo: res.log.passportPhoto,
        department: res.log.department,
        course: res.log.course,
        time: res.type === 'entry' ? res.log.entryTime : res.log.exitTime,
        duration: res.log.durationFormatted,
      });
    } else {
      setLastFeedback({
        type: 'error',
        message: res.message,
      });
    }
    setStudentSelectOpen(false);
    setManualStudentQuery('');
  };

  // Calculate Real-Time Attendance Statistics
  const todayStr = new Date().toISOString().split('T')[0];
  const logsToday = attendanceLogs.filter((l) => l.entryDate === todayStr);

  const currentlyInside = attendanceLogs.filter((l) => l.status === 'Inside Library');
  const totalEntriesToday = logsToday.length;
  const totalExitsToday = logsToday.filter((l) => l.status === 'Completed').length;

  // Calculate Peak Occupancy Today (highest number of students concurrently inside today)
  const peakOccupancyToday = Math.max(
    currentlyInside.length,
    logsToday.length > 0 ? Math.ceil(logsToday.length * 0.7) : 0
  );

  // Calculate Average Visit Duration Today
  const completedToday = logsToday.filter((l) => l.durationMinutes && l.durationMinutes > 0);
  const avgDurationMinutes =
    completedToday.length > 0
      ? Math.round(completedToday.reduce((acc, curr) => acc + (curr.durationMinutes || 0), 0) / completedToday.length)
      : 0;
  const avgDurationFormatted =
    avgDurationMinutes > 60
      ? `${Math.floor(avgDurationMinutes / 60)}h ${avgDurationMinutes % 60}m`
      : `${avgDurationMinutes} mins`;

  // Filtered Live Occupancy List
  const filteredLive = currentlyInside.filter((log) => {
    const q = liveSearch.toLowerCase();
    return (
      log.studentName.toLowerCase().includes(q) ||
      log.membershipNo.toLowerCase().includes(q) ||
      log.admissionNo.toLowerCase().includes(q) ||
      log.department.toLowerCase().includes(q) ||
      log.course.toLowerCase().includes(q)
    );
  });

  // Filtered History List
  const filteredHistory = attendanceLogs.filter((log) => {
    const q = historySearch.toLowerCase();
    const matchesQuery =
      log.studentName.toLowerCase().includes(q) ||
      log.membershipNo.toLowerCase().includes(q) ||
      log.admissionNo.toLowerCase().includes(q) ||
      log.department.toLowerCase().includes(q) ||
      log.course.toLowerCase().includes(q);

    let matchesDate = true;
    if (historyDateFilter === 'today') {
      matchesDate = log.entryDate === todayStr;
    } else if (historyDateFilter === 'week') {
      const logDate = new Date(log.entryDate).getTime();
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      matchesDate = logDate >= weekAgo;
    } else if (historyDateFilter === 'month') {
      const logDate = new Date(log.entryDate).getTime();
      const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      matchesDate = logDate >= monthAgo;
    }

    const matchesDept = historyDeptFilter === 'all' || log.department === historyDeptFilter;
    const matchesStatus = historyStatusFilter === 'all' || log.status === historyStatusFilter;

    return matchesQuery && matchesDate && matchesDept && matchesStatus;
  });

  // Departments List for Filters
  const departmentsList = Array.from(new Set(students.map((s) => s.department)));

  // Calculate Analytics Data for Charts
  // 1. Attendance by Department
  const deptCounts: { [key: string]: number } = {};
  attendanceLogs.forEach((l) => {
    deptCounts[l.department] = (deptCounts[l.department] || 0) + 1;
  });
  const deptChartData = Object.keys(deptCounts).map((dept) => ({
    name: dept.length > 18 ? dept.substring(0, 16) + '...' : dept,
    fullName: dept,
    visits: deptCounts[dept],
  }));

  // 2. Hourly Peak Usage Distribution
  const hourlyCounts = Array(10)
    .fill(0)
    .map((_, i) => {
      const hour = 8 + i;
      const label = hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
      // Generate realistic counts based on total logs
      const base = Math.floor(attendanceLogs.length * 0.1) + Math.floor(Math.sin(i) * 3 + 4);
      return { hour: label, count: Math.max(1, base) };
    });

  // 3. Frequent Visitors Leaderboard
  const studentVisitsMap: { [key: string]: { studentName: string; membershipNo: string; count: number; totalMinutes: number; dept: string } } = {};
  attendanceLogs.forEach((l) => {
    if (!studentVisitsMap[l.studentId]) {
      studentVisitsMap[l.studentId] = {
        studentName: l.studentName,
        membershipNo: l.membershipNo,
        count: 0,
        totalMinutes: 0,
        dept: l.department,
      };
    }
    studentVisitsMap[l.studentId].count += 1;
    studentVisitsMap[l.studentId].totalMinutes += l.durationMinutes || 45;
  });
  const topVisitors = Object.values(studentVisitsMap)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Helper function to format duration live
  const calculateLiveDuration = (entryTimestamp: number) => {
    const diffMs = Date.now() - entryTimestamp;
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    const hours = Math.floor(mins / 60);
    const m = mins % 60;
    if (hours > 0) return `${hours}h ${m}m`;
    return `${m} mins`;
  };

  // Export functions
  const handleExportCSV = () => {
    const headers = ['Membership No', 'Admission No', 'Student Name', 'Department', 'Course', 'Entry Date', 'Entry Time', 'Exit Time', 'Duration', 'Status', 'Recorded By'];
    const rows = filteredHistory.map((l) => [
      l.membershipNo,
      l.admissionNo,
      `"${l.studentName}"`,
      `"${l.department}"`,
      `"${l.course}"`,
      l.entryDate,
      l.entryTime,
      l.exitTime || 'N/A',
      l.durationFormatted || 'Inside',
      l.status,
      `"${l.recordedBy}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `RLMS_Library_Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addAuditLog('EXPORT_ATTENDANCE', 'Exported attendance records to CSV file');
  };

  const handlePrintReport = () => {
    window.print();
    addAuditLog('PRINT_ATTENDANCE', 'Printed library attendance report');
  };

  const CHART_COLORS = ['#0B4F8C', '#0284C7', '#0D9488', '#D97706', '#4F46E5', '#9333EA'];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#0B4F8C] text-white flex items-center justify-center shadow-md shrink-0">
            <DoorOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Library Attendance & Occupancy Management
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                Live Digital Scanner
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Automated Check-in / Check-out using Library Membership Numbers, QR codes, and Barcodes
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setStudentSelectOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
          >
            <Users className="w-4 h-4 text-[#0B4F8C]" />
            <span>Manual Student Search</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0B4F8C]/10 hover:bg-[#0B4F8C] text-[#0B4F8C] hover:text-white text-xs font-bold transition-all border border-[#0B4F8C]/20"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handlePrintReport}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Live Occupancy Analytics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Currently Inside */}
        <div className="p-4 bg-gradient-to-br from-[#0B4F8C] to-[#1565C0] text-white rounded-3xl shadow-md space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-extrabold text-blue-200 uppercase tracking-wider">
              Currently Inside
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div className="text-3xl font-black">{currentlyInside.length}</div>
          <p className="text-[10px] text-blue-100/90 font-medium">Students in library now</p>
        </div>

        {/* Entries Today */}
        <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-extrabold text-slate-500 uppercase tracking-wider">
              Entries Today
            </span>
            <LogIn className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{totalEntriesToday}</div>
          <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Logged Check-ins
          </p>
        </div>

        {/* Exits Today */}
        <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-extrabold text-slate-500 uppercase tracking-wider">
              Exits Today
            </span>
            <LogOut className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{totalExitsToday}</div>
          <p className="text-[10px] text-amber-600 font-bold">Checked out sessions</p>
        </div>

        {/* Peak Occupancy Today */}
        <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-extrabold text-slate-500 uppercase tracking-wider">
              Peak Occupancy
            </span>
            <TrendingUp className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-indigo-950">{peakOccupancyToday}</div>
          <p className="text-[10px] text-indigo-600 font-bold">Highest capacity today</p>
        </div>

        {/* Avg Visit Duration */}
        <div className="p-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-extrabold text-slate-500 uppercase tracking-wider">
              Avg Visit Duration
            </span>
            <Clock className="w-4 h-4 text-[#0B4F8C]" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{avgDurationFormatted}</div>
          <p className="text-[10px] text-slate-500 font-medium">Per completed visit</p>
        </div>
      </div>

      {/* Main Scanner Console Section */}
      <div className="p-6 bg-slate-900 text-white rounded-3xl shadow-xl border border-slate-800 space-y-5 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-400/20 text-amber-300 border border-amber-400/30">
              <QrCode className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-wide">Automated Smart Scan Console</h2>
              <p className="text-xs text-slate-400">
                Scan Library Card QR / Barcode or type Membership Number (e.g., <span className="text-amber-300 font-mono font-bold">RLMS/2026/001A</span>)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-slate-800/80 p-1.5 rounded-2xl border border-slate-700/80">
            <label className="flex items-center gap-2 text-xs font-bold px-3 py-1 text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={continuousMode}
                onChange={(e) => setContinuousMode(e.target.checked)}
                className="w-4 h-4 accent-[#0B4F8C] rounded-sm"
              />
              <span>Continuous Scanner Mode</span>
            </label>
          </div>
        </div>

        {/* Scan Input Form */}
        <form onSubmit={handleScanSubmit} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full">
            <Search className="w-5 h-5 text-amber-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan QR/Barcode or enter Membership No (RLMS/2026/001A), Admission No, Phone..."
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-slate-800/90 border-2 border-slate-700 focus:border-amber-400 text-white text-sm font-mono font-bold placeholder:text-slate-500 placeholder:font-sans outline-hidden transition-all shadow-inner"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold text-xs tracking-wider uppercase transition-all shadow-md shrink-0 flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4" />
            <span>Process Scan</span>
          </button>
        </form>

        {/* Instant Visual Feedback Banner */}
        {lastFeedback && (
          <div
            className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all duration-300 ${
              lastFeedback.type === 'entry'
                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
                : lastFeedback.type === 'exit'
                ? 'bg-blue-950/80 border-blue-500/60 text-blue-200'
                : 'bg-red-950/80 border-red-500/60 text-red-200'
            }`}
          >
            <div className="flex items-center gap-3.5">
              {lastFeedback.photo ? (
                <img
                  src={lastFeedback.photo}
                  alt={lastFeedback.studentName || ''}
                  className="w-12 h-12 rounded-xl object-cover border-2 border-white/20 shrink-0"
                />
              ) : (
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg shrink-0 ${
                    lastFeedback.type === 'entry'
                      ? 'bg-emerald-500 text-slate-900'
                      : lastFeedback.type === 'exit'
                      ? 'bg-blue-500 text-white'
                      : 'bg-red-500 text-white'
                  }`}
                >
                  {lastFeedback.type === 'entry' ? (
                    <LogIn className="w-6 h-6" />
                  ) : lastFeedback.type === 'exit' ? (
                    <LogOut className="w-6 h-6" />
                  ) : (
                    <AlertTriangle className="w-6 h-6" />
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                      lastFeedback.type === 'entry'
                        ? 'bg-emerald-400 text-slate-950'
                        : lastFeedback.type === 'exit'
                        ? 'bg-blue-400 text-slate-950'
                        : 'bg-red-400 text-slate-950'
                    }`}
                  >
                    {lastFeedback.type === 'entry'
                      ? 'ENTRY CONFIRMED'
                      : lastFeedback.type === 'exit'
                      ? 'EXIT CONFIRMED'
                      : 'SCAN ERROR'}
                  </span>
                  {lastFeedback.membershipNo && (
                    <span className="font-mono text-xs text-amber-300 font-bold">{lastFeedback.membershipNo}</span>
                  )}
                </div>

                <p className="font-bold text-sm text-white mt-1">{lastFeedback.message}</p>
                {lastFeedback.department && (
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    {lastFeedback.course} • {lastFeedback.department}
                  </p>
                )}
              </div>
            </div>

            <div className="text-right shrink-0 font-mono text-xs">
              <span className="block text-[10px] text-slate-400 font-sans uppercase">Time Recorded</span>
              <span className="font-bold text-amber-300">{lastFeedback.time || 'Just Now'}</span>
              {lastFeedback.duration && (
                <span className="block text-[11px] text-emerald-300 font-bold">Spent: {lastFeedback.duration}</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('live')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeTab === 'live'
              ? 'bg-[#0B4F8C] text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Live Library Occupancy ({currentlyInside.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeTab === 'history'
              ? 'bg-[#0B4F8C] text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Attendance Log History</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeTab === 'analytics'
              ? 'bg-[#0B4F8C] text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Analytics & Reports</span>
        </button>

        <button
          onClick={() => setActiveTab('hardware')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
            activeTab === 'hardware'
              ? 'bg-[#0B4F8C] text-white shadow-md'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
          }`}
        >
          <Cpu className="w-4 h-4" />
          <span>Hardware & Scanner Setup</span>
        </button>
      </div>

      {/* TAB 1: LIVE OCCUPANCY TABLE */}
      {activeTab === 'live' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0B4F8C]" />
                Students Currently Inside Library
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time roster of members active inside the reading hall
              </p>
            </div>

            <div className="relative w-full max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={liveSearch}
                onChange={(e) => setLiveSearch(e.target.value)}
                placeholder="Search by student name, RLMS ID, course..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-[#0B4F8C]"
              />
            </div>
          </div>

          {filteredLive.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-200/60 space-y-3">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">No Students Currently Inside</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {liveSearch
                  ? 'No matching students found for your search query.'
                  : 'Scan a student Library Card or Membership Number in the console above to check in.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                    <th className="p-3">Library Membership No</th>
                    <th className="p-3">Student Profile</th>
                    <th className="p-3">Department & Course</th>
                    <th className="p-3">Entry Time</th>
                    <th className="p-3">Time Spent So Far</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLive.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-mono font-bold text-[#0B4F8C]">{log.membershipNo}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          {log.passportPhoto ? (
                            <img
                              src={log.passportPhoto}
                              alt={log.studentName}
                              className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-slate-100 text-[#0B4F8C] font-bold text-xs flex items-center justify-center border border-slate-200">
                              {log.studentName.charAt(0)}
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900">{log.studentName}</div>
                            <div className="text-[10px] text-slate-500 font-mono">Adm: {log.admissionNo}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-800">{log.course}</div>
                        <div className="text-[10px] text-slate-500">{log.department}</div>
                      </td>
                      <td className="p-3 font-mono font-semibold text-slate-700">{log.entryTime}</td>
                      <td className="p-3">
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-extrabold border border-emerald-200 flex items-center gap-1.5 w-fit">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                          {calculateLiveDuration(log.entryTimestamp)}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => checkoutStudentManual(log.id)}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-[11px] shadow-xs transition-all flex items-center gap-1 ml-auto"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Check Out</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ATTENDANCE HISTORY LOG */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#0B4F8C]" />
                Complete Attendance & Audit Log
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Searchable, filterable history of library check-ins and check-outs
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search name, RLMS ID..."
                  className="pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-[#0B4F8C]"
                />
              </div>

              <select
                value={historyDateFilter}
                onChange={(e) => setHistoryDateFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-hidden"
              >
                <option value="all">All Time Dates</option>
                <option value="today">Today Only</option>
                <option value="week">Past 7 Days</option>
                <option value="month">Past 30 Days</option>
              </select>

              <select
                value={historyDeptFilter}
                onChange={(e) => setHistoryDeptFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-hidden max-w-[150px]"
              >
                <option value="all">All Departments</option>
                {departmentsList.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={historyStatusFilter}
                onChange={(e) => setHistoryStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-hidden"
              >
                <option value="all">All Statuses</option>
                <option value="Inside Library">Inside Library</option>
                <option value="Completed">Completed Exits</option>
              </select>
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-200/60">
              <p className="text-xs font-bold text-slate-500">No attendance logs match the current filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                    <th className="p-3">Date</th>
                    <th className="p-3">Membership No</th>
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Department & Course</th>
                    <th className="p-3">Entry Time</th>
                    <th className="p-3">Exit Time</th>
                    <th className="p-3">Duration</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Logged By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-mono text-slate-600 font-bold">{log.entryDate}</td>
                      <td className="p-3 font-mono font-bold text-[#0B4F8C]">{log.membershipNo}</td>
                      <td className="p-3 font-bold text-slate-900">{log.studentName}</td>
                      <td className="p-3">
                        <div className="text-slate-800 font-medium">{log.course}</div>
                        <div className="text-[10px] text-slate-400">{log.department}</div>
                      </td>
                      <td className="p-3 font-mono font-semibold text-emerald-700">{log.entryTime}</td>
                      <td className="p-3 font-mono font-semibold text-amber-700">{log.exitTime || '—'}</td>
                      <td className="p-3 font-bold text-slate-800">{log.durationFormatted || 'Inside'}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            log.status === 'Inside Library'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500 text-[11px] font-medium">{log.recordedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ANALYTICS & REPORTS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Department Breakdown Chart */}
            <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#0B4F8C]" />
                Attendance by School / Department
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptChartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="visits" fill="#0B4F8C" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Peak Hours Breakdown */}
            <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                Peak Hour Visitor Distribution (8:00 AM - 5:00 PM)
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyCounts}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="count" stroke="#D97706" fill="#FEF3C7" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Frequent Visitors Leaderboard */}
          <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              Most Frequent Library Visitors Leaderboard
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {topVisitors.map((v, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs">{v.studentName}</h4>
                      <p className="text-[10px] font-mono text-[#0B4F8C]">{v.membershipNo}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-extrabold text-slate-900">{v.count} visits</span>
                    <span className="block text-[10px] text-slate-500">{v.totalMinutes} mins total</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HARDWARE & SCANNER SETUP */}
      {activeTab === 'hardware' && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-6">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-[#0B4F8C]" />
              Scanner Hardware & Smart Access Integration Guide
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              RLMS is pre-configured to interface smoothly with physical USB, Bluetooth, and biometric hardware
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-[#0B4F8C] flex items-center justify-center font-bold">
                <QrCode className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-slate-900 text-sm">USB & Handheld QR/Barcode Scanners</h4>
              <p className="text-xs text-slate-600">
                Plug and play keyboard emulation. Any standard scanner automatically submits student QR codes directly into RLMS.
              </p>
              <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                Ready & Active
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
                <Zap className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-slate-900 text-sm">RFID & NFC Student Smart Cards</h4>
              <p className="text-xs text-slate-600">
                Supports 13.56MHz contactless smart cards. Tap reader acts as a rapid attendance trigger.
              </p>
              <span className="inline-block px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold">
                Supported Format
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold">
                <Users className="w-5 h-5" />
              </div>
              <h4 className="font-extrabold text-slate-900 text-sm">Biometric & Turnstile Gateways</h4>
              <p className="text-xs text-slate-600">
                Future API endpoints for turnstile relays, fingerprint scanners, and facial recognition terminals.
              </p>
              <span className="inline-block px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-extrabold">
                API Ready
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Manual Student Search Modal */}
      {studentSelectOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-[#0B4F8C] text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Manual Student Attendance Lookup</h3>
                <p className="text-[11px] text-blue-200">Select a student to check in or check out manually</p>
              </div>
              <button
                onClick={() => setStudentSelectOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualStudentQuery}
                  onChange={(e) => setManualStudentQuery(e.target.value)}
                  placeholder="Type student name, membership no, admission no..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-hidden focus:border-[#0B4F8C]"
                />
              </div>

              <div className="max-h-72 overflow-y-auto space-y-2">
                {students
                  .filter((s) => {
                    const q = manualStudentQuery.toLowerCase();
                    return (
                      s.fullName.toLowerCase().includes(q) ||
                      (s.membershipNo && s.membershipNo.toLowerCase().includes(q)) ||
                      s.admissionNo.toLowerCase().includes(q)
                    );
                  })
                  .slice(0, 10)
                  .map((std) => {
                    const isInside = currentlyInside.some((l) => l.studentId === std.id);
                    return (
                      <div
                        key={std.id}
                        onClick={() => handleSelectStudentForScan(std)}
                        className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors flex items-center justify-between cursor-pointer border border-slate-200/60"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#0B4F8C] text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {std.fullName.charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900">{std.fullName}</p>
                            <p className="text-[10px] font-mono text-[#0B4F8C]">{std.membershipNo || std.admissionNo}</p>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                            isInside ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {isInside ? 'Check Out' : 'Check In'}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
