import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  Plus,
  Filter,
  Grid,
  List,
  QrCode,
  Edit2,
  Trash2,
  BookOpenCheck,
  CheckCircle2,
  X,
  Upload,
  Download,
  Eye,
  Printer,
  Sparkles,
} from 'lucide-react';
import { useLibrary } from '../../context/LibraryContext';
import { Book, BookCondition, BookStatus } from '../../types';

export const BooksView: React.FC = () => {
  const {
    books,
    addBook,
    updateBook,
    deleteBook,
    categories,
    shelves,
    setQuickIssueModalOpen,
    currentUser,
  } = useLibrary();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedCondition, setSelectedCondition] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [barcodeModalBook, setBarcodeModalBook] = useState<Book | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    author: '',
    publisher: '',
    category: categories[0]?.name || 'Computer Science & IT',
    shelfNumber: shelves[0]?.code || 'A1-01',
    isbn: '',
    barcode: '',
    qrCode: '',
    edition: '1st Edition',
    language: 'English',
    pages: 300,
    publicationYear: 2024,
    description: '',
    totalCopies: 5,
    availableCopies: 5,
    condition: 'New' as BookCondition,
    status: 'Available' as BookStatus,
    coverUrl: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=400',
  });

  const filteredBooks = books.filter((b) => {
    const matchesSearch =
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.author.toLowerCase().includes(search.toLowerCase()) ||
      b.isbn.includes(search) ||
      b.barcode.includes(search) ||
      b.shelfNumber.toLowerCase().includes(search.toLowerCase());

    const matchesCategory = selectedCategory === 'ALL' || b.category === selectedCategory;
    const matchesCondition = selectedCondition === 'ALL' || b.condition === selectedCondition;

    return matchesSearch && matchesCategory && matchesCondition;
  });

  const handleOpenAddModal = () => {
    const randomIsbn = `978-013${Math.floor(1000000 + Math.random() * 9000000)}`;
    setFormData({
      title: '',
      subtitle: '',
      author: '',
      publisher: '',
      category: categories[0]?.name || 'Computer Science & IT',
      shelfNumber: shelves[0]?.code || 'A1-01',
      isbn: randomIsbn,
      barcode: randomIsbn.replace(/-/g, ''),
      qrCode: `RLMS-BK-${Date.now().toString().slice(-4)}`,
      edition: '1st Edition',
      language: 'English',
      pages: 320,
      publicationYear: 2025,
      description: '',
      totalCopies: 5,
      availableCopies: 5,
      condition: 'New',
      status: 'Available',
      coverUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
    });
    setAddModalOpen(true);
  };

  const handleSubmitBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBook) {
      updateBook(editingBook.id, formData);
      setEditingBook(null);
    } else {
      addBook(formData);
      setAddModalOpen(false);
    }
  };

  const handleEditBookClick = (book: Book) => {
    setEditingBook(book);
    setFormData({
      title: book.title,
      subtitle: book.subtitle || '',
      author: book.author,
      publisher: book.publisher,
      category: book.category,
      shelfNumber: book.shelfNumber,
      isbn: book.isbn,
      barcode: book.barcode,
      qrCode: book.qrCode,
      edition: book.edition || '1st Edition',
      language: book.language,
      pages: book.pages,
      publicationYear: book.publicationYear,
      description: book.description,
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
      condition: book.condition,
      status: book.status,
      coverUrl: book.coverUrl,
    });
  };

  const exportCSV = () => {
    const headers = ['Title', 'Author', 'ISBN', 'Category', 'Shelf', 'Total Copies', 'Available Copies', 'Condition'];
    const rows = books.map((b) => [
      `"${b.title}"`,
      `"${b.author}"`,
      b.isbn,
      `"${b.category}"`,
      b.shelfNumber,
      b.totalCopies,
      b.availableCopies,
      b.condition,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `RLMS_Books_Catalog_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#0B4F8C]" />
            Books Inventory & Catalog
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage {books.length} unique book titles, physical copies, barcodes, and shelf assignments
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all border border-slate-200"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>

          {currentUser.role !== 'Student' && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B4F8C] hover:bg-[#083c6c] text-white text-xs font-extrabold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Book</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters & View Switcher */}
      <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author, ISBN, barcode, shelf..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-[#0B4F8C] outline-hidden"
          />
        </div>

        {/* Category & Condition Dropdowns */}
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 outline-hidden"
          >
            <option value="ALL">All Categories ({categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedCondition}
            onChange={(e) => setSelectedCondition(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 outline-hidden"
          >
            <option value="ALL">All Conditions</option>
            <option value="New">New</option>
            <option value="Good">Good</option>
            <option value="Worn">Worn</option>
            <option value="Damaged">Damaged</option>
          </select>

          {/* Toggle View */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'grid' ? 'bg-white shadow-xs text-[#0B4F8C]' : 'text-slate-500'}`}
              title="Grid View"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors ${viewMode === 'table' ? 'bg-white shadow-xs text-[#0B4F8C]' : 'text-slate-500'}`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Grid or Table Display */}
      {filteredBooks.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-[#0B4F8C] flex items-center justify-center mx-auto">
            <BookOpen className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900">No Books Found in Catalog</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {search
                ? 'No catalog items match your search filters.'
                : 'The library catalog is currently empty. Add your first book entry to get started.'}
            </p>
          </div>
          {currentUser.role !== 'Student' && !search && (
            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B4F8C] hover:bg-[#083c6c] text-white text-xs font-extrabold shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Book to Catalog</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredBooks.map((book) => (
            <div
              key={book.id}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col group"
            >
              <div className="relative h-48 bg-slate-100 overflow-hidden flex items-center justify-center">
                <img
                  src={book.coverUrl}
                  alt={book.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-80" />

                <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0B4F8C] text-white shadow-xs">
                    {book.category}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-slate-800 backdrop-blur-xs">
                    Shelf: {book.shelfNumber}
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 right-3 text-white">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      book.availableCopies > 0 ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
                    }`}
                  >
                    {book.availableCopies}/{book.totalCopies} Copies Available
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">{book.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{book.author}</p>
                </div>

                <div className="text-[11px] text-slate-500 space-y-1 font-mono pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span>ISBN:</span>
                    <span className="font-semibold text-slate-800">{book.isbn}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Condition:</span>
                    <span className="font-bold text-slate-700">{book.condition}</span>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100">
                  <button
                    onClick={() => setBarcodeModalBook(book)}
                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                    title="Print Barcode Label"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>

                  {currentUser.role !== 'Student' && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleEditBookClick(book)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-blue-100 text-slate-700 hover:text-[#0B4F8C] transition-colors"
                        title="Edit Book Details"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteBook(book.id)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-red-100 text-slate-700 hover:text-red-600 transition-colors"
                        title="Delete Book"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px] bg-slate-50">
                  <th className="py-3 px-4">Title & Author</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Shelf</th>
                  <th className="py-3 px-4">ISBN / Barcode</th>
                  <th className="py-3 px-4">Copies</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBooks.map((book) => (
                  <tr key={book.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          className="w-8 h-10 object-cover rounded border border-slate-200 shrink-0"
                        />
                        <div>
                          <p className="font-bold text-slate-900">{book.title}</p>
                          <p className="text-[10px] text-slate-500">{book.author}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{book.category}</td>
                    <td className="py-3 px-4 font-mono font-bold text-[#0B4F8C]">{book.shelfNumber}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{book.isbn}</td>
                    <td className="py-3 px-4">
                      <span className="font-extrabold text-slate-800">
                        {book.availableCopies} / {book.totalCopies}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                        {book.condition}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => setBarcodeModalBook(book)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                          title="Print Label"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        {currentUser.role !== 'Student' && (
                          <>
                            <button
                              onClick={() => handleEditBookClick(book)}
                              className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-600"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => deleteBook(book.id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Book Modal */}
      {(addModalOpen || editingBook) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-[#0B4F8C] text-white flex items-center justify-between">
              <h2 className="text-base font-bold">{editingBook ? 'Edit Book Record' : 'Add New Book to RLMS'}</h2>
              <button
                onClick={() => {
                  setAddModalOpen(false);
                  setEditingBook(null);
                }}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitBook} className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Book Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-hidden focus:border-[#0B4F8C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Author Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.author}
                    onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-hidden focus:border-[#0B4F8C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-hidden focus:border-[#0B4F8C]"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shelf Number *</label>
                  <select
                    value={formData.shelfNumber}
                    onChange={(e) => setFormData({ ...formData, shelfNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-hidden focus:border-[#0B4F8C]"
                  >
                    {shelves.map((s) => (
                      <option key={s.id} value={s.code}>
                        {s.code} ({s.section} - {s.floor})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ISBN Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.isbn}
                    onChange={(e) => setFormData({ ...formData, isbn: e.target.value, barcode: e.target.value.replace(/-/g, '') })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-semibold outline-hidden focus:border-[#0B4F8C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Publisher</label>
                  <input
                    type="text"
                    value={formData.publisher}
                    onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-[#0B4F8C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Total Copies</label>
                  <input
                    type="number"
                    min="1"
                    value={formData.totalCopies}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        totalCopies: parseInt(e.target.value) || 1,
                        availableCopies: parseInt(e.target.value) || 1,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-[#0B4F8C]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Book Condition</label>
                  <select
                    value={formData.condition}
                    onChange={(e) => setFormData({ ...formData, condition: e.target.value as BookCondition })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-[#0B4F8C]"
                  >
                    <option value="New">New</option>
                    <option value="Good">Good</option>
                    <option value="Worn">Worn</option>
                    <option value="Damaged">Damaged</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Book Cover Image URL</label>
                <input
                  type="text"
                  value={formData.coverUrl}
                  onChange={(e) => setFormData({ ...formData, coverUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-[#0B4F8C]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Book Description</label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs outline-hidden focus:border-[#0B4F8C]"
                  placeholder="Summary of chapters or topics..."
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAddModalOpen(false);
                    setEditingBook(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-[#0B4F8C] hover:bg-[#083c6c] text-white text-xs font-bold shadow-md"
                >
                  Save Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Barcode Label Modal */}
      {barcodeModalBook && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="font-extrabold text-slate-900 text-sm">Printable Book Label</span>
              <button
                onClick={() => setBarcodeModalBook(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-2">
              <p className="font-extrabold text-slate-900 text-xs">{barcodeModalBook.title}</p>
              <p className="text-[10px] text-slate-500">Shelf: {barcodeModalBook.shelfNumber} • {barcodeModalBook.category}</p>

              {/* Barcode visual SVG representation */}
              <div className="my-3 py-2 px-4 bg-white rounded-xl border border-slate-200 flex flex-col items-center justify-center">
                <div className="flex items-center justify-center gap-1 h-12 w-full">
                  {[...Array(28)].map((_, i) => (
                    <div
                      key={i}
                      className={`h-full ${i % 2 === 0 ? 'w-1 bg-slate-900' : i % 3 === 0 ? 'w-0.5 bg-slate-900' : 'w-1.5 bg-slate-900'}`}
                    />
                  ))}
                </div>
                <p className="font-mono text-xs font-bold text-slate-800 tracking-widest mt-1">
                  {barcodeModalBook.barcode}
                </p>
              </div>

              <div className="text-[10px] font-mono text-slate-400">
                QR Tag: {barcodeModalBook.qrCode}
              </div>
            </div>

            <button
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-[#0B4F8C] hover:bg-[#083c6c] text-white text-xs font-bold shadow-md flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Shelf Sticker</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
