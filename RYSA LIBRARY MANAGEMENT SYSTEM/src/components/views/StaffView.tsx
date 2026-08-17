import React, { useState } from 'react';
import { UserCheck, Search, Plus, Shield, Mail, Phone, X, Edit2, Trash2, CheckCircle2, XCircle, Clock, Building2, Filter } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';
import { Staff } from '../../types';

export const StaffView: React.FC = () => {
  const { staff, addStaff, updateStaff, deleteStaff, currentUser } = useLibrary();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | 'Administrator' | 'Librarian'>('All');
  const [shiftFilter, setShiftFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);

  // Form State
  const [fullName, setFullName] = useState('');
  const [staffNo, setStaffNo] = useState('');
  const [role, setRole] = useState<'Librarian' | 'Administrator'>('Librarian');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState('Circulation & Reference');
  const [shift, setShift] = useState('Morning (8:00 AM - 4:00 PM)');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Delete Confirmation State
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredStaff = staff.filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      s.staffNo.toLowerCase().includes(search.toLowerCase()) ||
      s.department.toLowerCase().includes(search.toLowerCase());

    const matchesRole = roleFilter === 'All' || s.role === roleFilter;
    const matchesShift = shiftFilter === 'All' || s.shift === shiftFilter;
    const matchesStatus = statusFilter === 'All' || s.status === statusFilter;

    return matchesSearch && matchesRole && matchesShift && matchesStatus;
  });

  const handleOpenAdd = () => {
    setEditingStaff(null);
    setFullName('');
    setStaffNo(`LIB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
    setRole('Librarian');
    setEmail('');
    setPhone('');
    setDepartment('Circulation & Reference');
    setShift('Morning (8:00 AM - 4:00 PM)');
    setStatus('Active');
    setAvatarUrl('');
    setModalOpen(true);
  };

  const handleOpenEdit = (member: Staff) => {
    setEditingStaff(member);
    setFullName(member.fullName);
    setStaffNo(member.staffNo);
    setRole(member.role);
    setEmail(member.email);
    setPhone(member.phone);
    setDepartment(member.department);
    setShift(member.shift || 'Morning (8:00 AM - 4:00 PM)');
    setStatus(member.status);
    setAvatarUrl(member.avatarUrl || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;

    if (editingStaff) {
      updateStaff(editingStaff.id, {
        fullName,
        staffNo,
        role,
        email,
        phone,
        department,
        shift,
        status,
        avatarUrl,
      });
    } else {
      addStaff({
        fullName,
        staffNo,
        role,
        email,
        phone,
        department,
        shift,
        status,
        avatarUrl,
      });
    }

    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    deleteStaff(id);
    setDeletingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-[#0B4F8C]" />
            Librarians & Staff Roster
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage personnel accounts, shift rosters, departmental roles, and circulation privileges
          </p>
        </div>

        {currentUser.role !== 'Student' && (
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B4F8C] hover:bg-[#083c6c] text-white text-xs font-extrabold shadow-md transition-all shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Register Staff Member</span>
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by staff name, email, ID number, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20 focus:border-[#0B4F8C]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold px-2">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as any)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
          >
            <option value="All">All Roles</option>
            <option value="Administrator">Administrator</option>
            <option value="Librarian">Librarian</option>
          </select>

          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
          >
            <option value="All">All Shifts</option>
            <option value="Morning (8:00 AM - 4:00 PM)">Morning Shift</option>
            <option value="Afternoon/Evening (12:00 PM - 8:00 PM)">Afternoon Shift</option>
            <option value="Night Duty">Night Duty</option>
            <option value="Full Time">Full Time</option>
            <option value="Weekend Duty">Weekend Duty</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      {/* Staff Roster Grid / Empty State */}
      {filteredStaff.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-[#0B4F8C] flex items-center justify-center mx-auto">
            <UserCheck className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">No Staff Accounts Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {search || roleFilter !== 'All' || shiftFilter !== 'All' || statusFilter !== 'All'
                ? 'No staff members match your filter query.'
                : 'No staff or librarian accounts exist in the roster yet. Register your first librarian account.'}
            </p>
          </div>
          {currentUser.role !== 'Student' && !search && (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B4F8C] hover:bg-[#083c6c] text-white text-xs font-extrabold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Register First Staff Member</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStaff.map((member) => (
            <div
              key={member.id}
              className="p-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-4">
                {/* Header info */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.fullName}
                        className="w-12 h-12 rounded-2xl object-cover border-2 border-[#0B4F8C]/20 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[#0B4F8C] font-extrabold text-base flex items-center justify-center border-2 border-[#0B4F8C]/20 shrink-0">
                        {member.fullName.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-slate-900 text-sm truncate">{member.fullName}</h3>
                      <p className="text-[10px] text-slate-400 font-mono">ID: {member.staffNo}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            member.role === 'Administrator'
                              ? 'bg-purple-100 text-purple-900'
                              : 'bg-blue-100 text-blue-900'
                          }`}
                        >
                          {member.role}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            member.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {member.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {currentUser.role !== 'Student' && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleOpenEdit(member)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-[#0B4F8C] hover:bg-slate-100 transition-colors"
                        title="Edit Staff Member"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeletingId(member.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete Staff Member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Details list */}
                <div className="p-3 bg-slate-50/80 rounded-2xl space-y-2 text-xs border border-slate-100">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Building2 className="w-3 h-3 text-slate-400" />
                      Department
                    </span>
                    <span className="font-bold text-slate-800">{member.department}</span>
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-slate-400" />
                      Shift Schedule
                    </span>
                    <span className="font-semibold text-slate-700">{member.shift || 'Full Time'}</span>
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Mail className="w-3 h-3 text-slate-400" />
                      Email
                    </span>
                    <span className="font-mono text-slate-800 truncate max-w-[140px]">{member.email}</span>
                  </div>

                  {member.phone && (
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        Phone
                      </span>
                      <span className="font-mono text-slate-800">{member.phone}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Staff Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg p-6 space-y-5 animate-in fade-in zoom-in duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-extrabold text-slate-900">
                {editingStaff ? 'Edit Staff Member Details' : 'Register New Staff Member'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Sarah Jenkins"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Staff No / ID *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. LIB-2026-004"
                    value={staffNo}
                    onChange={(e) => setStaffNo(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    System Role *
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-medium focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
                  >
                    <option value="Librarian">Librarian</option>
                    <option value="Administrator">Administrator</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. sarah.j@rysa.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. +1 555-0198"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Department
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Circulation & Reference"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Shift Roster *
                  </label>
                  <select
                    value={shift}
                    onChange={(e) => setShift(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-medium focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
                  >
                    <option value="Morning (8:00 AM - 4:00 PM)">Morning (8:00 AM - 4:00 PM)</option>
                    <option value="Afternoon/Evening (12:00 PM - 8:00 PM)">Afternoon/Evening (12:00 PM - 8:00 PM)</option>
                    <option value="Night Duty">Night Duty</option>
                    <option value="Full Time">Full Time</option>
                    <option value="Weekend Duty">Weekend Duty</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold text-slate-700 mb-1">
                    Account Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white font-medium focus:outline-none focus:ring-2 focus:ring-[#0B4F8C]/20"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0B4F8C] hover:bg-[#083c6c] text-white font-extrabold shadow-sm transition-all"
                >
                  {editingStaff ? 'Save Changes' : 'Register Staff Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-sm p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Delete Staff Account?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to remove this staff account from the roster? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={() => setDeletingId(null)}
                className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-100 transition-colors text-xs"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deletingId)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold shadow-sm transition-all text-xs"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
