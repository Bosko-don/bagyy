import React, { useState } from 'react';
import { Layers, MapPin, Search, BookOpen, ChevronRight, CheckCircle2 } from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';

export const InventoryView: React.FC = () => {
  const { shelves, books, setActiveView } = useLibrary();

  const [selectedShelfCode, setSelectedShelfCode] = useState<string>('A1-01');

  const selectedShelf = shelves.find((s) => s.code === selectedShelfCode) || shelves[0];
  const booksOnShelf = books.filter((b) => b.shelfNumber === selectedShelfCode);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-600" />
            Interactive Shelf Map & Inventory Location Matrix
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Visual floor plan, physical shelf capacities, section mapping, and real-time book placement
          </p>
        </div>
      </div>

      {shelves.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-purple-600 flex items-center justify-center mx-auto">
            <Layers className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">No Shelves Configured</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No physical shelves exist in the inventory location matrix yet. Register categories and shelf numbers to organize floor locations.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Interactive Shelves Grid */}
          <div className="lg:col-span-1 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-purple-600" />
              Library Floor Shelves Directory
            </h3>

            <div className="space-y-2">
              {shelves.map((sh) => {
                const count = books.filter((b) => b.shelfNumber === sh.code).reduce((acc, b) => acc + b.totalCopies, 0);
                const isSelected = selectedShelfCode === sh.code;

                return (
                  <div
                    key={sh.id}
                    onClick={() => setSelectedShelfCode(sh.code)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-purple-50/80 border-purple-600 ring-2 ring-purple-600/20'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-xs text-slate-900">{sh.code}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {sh.floor}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 font-medium">{sh.category}</p>
                      <p className="text-[10px] text-slate-400">Section: {sh.section}</p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-black text-slate-900">{count}</span>
                      <span className="text-[10px] text-slate-400 font-mono block">/ {sh.capacity} max</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Shelf Details & Books On Shelf */}
          <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            {selectedShelf && (
              <>
                <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-purple-300 tracking-wider">Selected Shelf</div>
                    <h2 className="text-xl font-black">{selectedShelf.code} - {selectedShelf.category}</h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Location: {selectedShelf.floor} • Section {selectedShelf.section}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-black text-amber-400">
                      {booksOnShelf.reduce((acc, b) => acc + b.totalCopies, 0)}
                    </span>
                    <p className="text-[10px] text-slate-300">Total copies placed</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                    Books Stored on Shelf {selectedShelf.code} ({booksOnShelf.length} Titles)
                  </h4>

                  {booksOnShelf.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl">
                      No books currently assigned to this shelf code.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {booksOnShelf.map((bk) => (
                        <div
                          key={bk.id}
                          className="p-3 rounded-2xl border border-slate-200/80 hover:border-purple-600 transition-all flex items-center gap-3 bg-slate-50/50"
                        >
                          <img
                            src={bk.coverUrl}
                            alt={bk.title}
                            className="w-10 h-13 object-cover rounded-md border border-slate-200 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 truncate">{bk.title}</p>
                            <p className="text-[10px] text-slate-500 truncate">{bk.author}</p>
                            <div className="flex items-center justify-between text-[10px] mt-1">
                              <span className="font-mono text-slate-400">ISBN: {bk.isbn}</span>
                              <span className="font-bold text-emerald-700">{bk.availableCopies} avail</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
