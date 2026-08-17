import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  doc,
  collection,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  getDocs
} from 'firebase/firestore';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { db, auth, testConnection, handleFirestoreError, OperationType, signInWithGoogle, logoutFirebase } from '../lib/firebase';
import {
  User,
  UserRole,
  Book,
  Student,
  Staff,
  Borrowing,
  Reservation,
  Fine,
  Category,
  Shelf,
  AuditLog,
  LibrarySettings,
  NotificationItem,
  BookCondition,
  AttendanceLog,
} from '../types';
import {
  initialSettings,
  initialBooks,
  initialStudents,
  initialStaff,
  initialBorrowings,
  initialReservations,
  initialFines,
  initialCategories,
  initialShelves,
  initialAuditLogs,
  initialNotifications,
  initialAttendanceLogs,
} from '../data/mockData';

import { generateNextMembershipNo } from '../utils/membership';

interface LibraryContextType {
  currentUser: User;
  firebaseUser: FirebaseUser | null;
  signInWithGoogle: () => Promise<FirebaseUser>;
  logoutFirebase: () => Promise<void>;
  switchUserRole: (role: UserRole) => void;
  settings: LibrarySettings;
  updateSettings: (newSettings: Partial<LibrarySettings>) => void;
  
  books: Book[];
  addBook: (book: Omit<Book, 'id' | 'addedAt' | 'borrowingCount'>) => Book;
  updateBook: (id: string, updates: Partial<Book>) => void;
  deleteBook: (id: string) => void;
  
  students: Student[];
  addStudent: (student: Omit<Student, 'id' | 'memberSince' | 'booksBorrowedCount' | 'outstandingFines' | 'readingPoints' | 'achievements'>) => Student;
  updateStudent: (id: string, updates: Partial<Student>) => void;
  
  staff: Staff[];
  addStaff: (staff: Omit<Staff, 'id'>) => Staff;
  updateStaff: (id: string, updates: Partial<Staff>) => void;
  deleteStaff: (id: string) => void;
  
  borrowings: Borrowing[];
  issueBook: (studentId: string, bookId: string, notes?: string) => { success: boolean; message: string; borrowing?: Borrowing };
  returnBook: (borrowingId: string, bookCondition?: BookCondition) => { success: boolean; message: string; fineAmount?: number };
  
  reservations: Reservation[];
  reserveBook: (studentId: string, bookId: string) => { success: boolean; message: string };
  cancelReservation: (id: string) => void;
  
  fines: Fine[];
  payFine: (fineId: string, method: 'Cash' | 'Card' | 'M-Pesa' | 'Waived') => void;
  
  categories: Category[];
  addCategory: (category: Omit<Category, 'id' | 'bookCount'>) => void;
  
  shelves: Shelf[];
  
  auditLogs: AuditLog[];
  addAuditLog: (action: string, details: string) => void;
  
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;

  attendanceLogs: AttendanceLog[];
  recordAttendanceScan: (scannedValue: string) => { success: boolean; message: string; type: 'entry' | 'exit'; log?: AttendanceLog };
  checkoutStudentManual: (attendanceId: string) => { success: boolean; message: string };
  
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  
  activeView: string;
  setActiveView: (view: string) => void;
  
  quickIssueModalOpen: boolean;
  setQuickIssueModalOpen: (open: boolean) => void;
  
  quickReturnModalOpen: boolean;
  setQuickReturnModalOpen: (open: boolean) => void;
  
  aiAssistantOpen: boolean;
  setAiAssistantOpen: (open: boolean) => void;

  resetToDefaults: () => void;
  exportDatabaseJSON: () => string;
  importDatabaseJSON: (jsonStr: string) => boolean;
  isFirebaseConnected: boolean;
}


const STORAGE_KEY = 'rysa_rlms_v1_store';

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export const LibraryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Load initial or stored state
  const loadStoredData = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.settings) {
          parsed.settings.libraryName = 'RYSA COMMUNITY LIBRARY SYSTEM';
        }
        return parsed;
      }
    } catch (e) {
      console.error('Failed to parse saved RLMS storage', e);
    }
    return {
      settings: initialSettings,
      books: initialBooks,
      students: initialStudents,
      staff: initialStaff,
      borrowings: initialBorrowings,
      reservations: initialReservations,
      fines: initialFines,
      categories: initialCategories,
      shelves: initialShelves,
      auditLogs: initialAuditLogs,
      notifications: initialNotifications,
      attendanceLogs: initialAttendanceLogs,
    };
  };

  const [store, setStore] = useState(loadStoredData);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isFirebaseConnected, setIsFirebaseConnected] = useState(false);

  // Sync to localStorage as fallback
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {
      console.error('Failed to save to localStorage', e);
    }
  }, [store]);

  // Test Firestore Connection & Listen to Auth changes
  useEffect(() => {
    const HAS_PURGED_KEY = 'rysa_demo_data_purged_v2';
    if (!localStorage.getItem(HAS_PURGED_KEY)) {
      localStorage.setItem(HAS_PURGED_KEY, 'true');
      resetToDefaults();
    }

    testConnection().then(() => setIsFirebaseConnected(true)).catch(() => {});

    const unsubAuth = onAuthStateChanged(auth, (usr) => {
      setFirebaseUser(usr);
      if (usr) {
        setCurrentUser(prev => ({
          ...prev,
          id: usr.uid,
          name: usr.displayName || prev.name,
          email: usr.email || prev.email,
          avatarUrl: usr.photoURL || prev.avatarUrl,
        }));
      }
    });

    return () => unsubAuth();
  }, []);

  // Sync collections from Firestore with initial seeding
  useEffect(() => {
    const unsubscribes: (() => void)[] = [];

    const syncCollection = <T extends { id: string }>(
      collectionPath: string,
      initialData: T[],
      onUpdate: (data: T[]) => void
    ) => {
      try {
        const colRef = collection(db, collectionPath);
        const unsub = onSnapshot(
          colRef,
          async (snapshot) => {
            if (snapshot.empty) {
              if (initialData.length > 0) {
                try {
                  const batch = writeBatch(db);
                  initialData.forEach((item) => {
                    batch.set(doc(db, collectionPath, item.id), item);
                  });
                  await batch.commit();
                } catch (seedErr) {
                  console.warn(`Failed to seed collection ${collectionPath}:`, seedErr);
                }
              } else {
                onUpdate([]);
              }
            } else {
              const items = snapshot.docs.map((d) => d.data() as T);
              onUpdate(items);
            }
          },
          (error) => {
            handleFirestoreError(error, OperationType.GET, collectionPath);
          }
        );
        unsubscribes.push(unsub);
      } catch (err) {
        console.error(`Error setting up snapshot for ${collectionPath}`, err);
      }
    };

    syncCollection<Book>('books', initialBooks, (data) => setStore(prev => ({ ...prev, books: data })));
    syncCollection<Category>('categories', initialCategories, (data) => setStore(prev => ({ ...prev, categories: data })));
    syncCollection<Student>('students', initialStudents, (data) => setStore(prev => ({ ...prev, students: data })));
    syncCollection<Staff>('staff', initialStaff, (data) => setStore(prev => ({ ...prev, staff: data })));
    syncCollection<Borrowing>('borrowings', initialBorrowings, (data) => setStore(prev => ({ ...prev, borrowings: data })));
    syncCollection<Reservation>('reservations', initialReservations, (data) => setStore(prev => ({ ...prev, reservations: data })));
    syncCollection<Fine>('fines', initialFines, (data) => setStore(prev => ({ ...prev, fines: data })));
    syncCollection<Shelf>('shelves', initialShelves, (data) => setStore(prev => ({ ...prev, shelves: data })));
    syncCollection<NotificationItem>('notifications', initialNotifications, (data) => setStore(prev => ({ ...prev, notifications: data })));

    // Settings single document
    try {
      const settingsRef = doc(db, 'settings', 'config');
      const unsubSettings = onSnapshot(
        settingsRef,
        async (snapshot) => {
          if (!snapshot.exists()) {
            try {
              await setDoc(settingsRef, initialSettings);
            } catch (err) {
              console.warn('Failed to seed settings doc:', err);
            }
          } else {
            const data = snapshot.data() as LibrarySettings;
            if (data.libraryName) {
              data.libraryName = 'RYSA COMMUNITY LIBRARY SYSTEM';
            }
            setStore(prev => ({ ...prev, settings: data }));
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, 'settings/config');
        }
      );
      unsubscribes.push(unsubSettings);
    } catch (err) {
      console.error('Error setting up settings listener', err);
    }

    return () => {
      unsubscribes.forEach(u => u());
    };
  }, []);

  // Current logged in user view
  const [currentUser, setCurrentUser] = useState<User>({
    id: 'stf-admin-01',
    name: 'Super Administrator',
    email: 'admin@rysa.edu',
    role: 'Administrator',
    department: 'Administration',
    avatarUrl: '',
    memberSince: '2024-01-01',
    status: 'Active',
  });

  const [activeView, setActiveView] = useState<string>('dashboard');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [quickIssueModalOpen, setQuickIssueModalOpen] = useState(false);
  const [quickReturnModalOpen, setQuickReturnModalOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);

  const switchUserRole = (role: UserRole) => {
    if (role === 'Administrator') {
      setCurrentUser({
        id: 'stf-admin-01',
        name: 'Super Administrator',
        email: 'admin@rysa.edu',
        role: 'Administrator',
        department: 'Administration',
        avatarUrl: '',
        memberSince: '2024-01-01',
        status: 'Active',
      });
    } else if (role === 'Librarian') {
      setCurrentUser({
        id: 'stf-lib-01',
        name: 'Head Librarian',
        email: 'librarian@rysa.edu',
        role: 'Librarian',
        department: 'Circulation & Reference',
        avatarUrl: '',
        memberSince: '2024-05-10',
        status: 'Active',
      });
    } else {
      const std = (store.students || [])[0];
      if (std) {
        setCurrentUser({
          id: std.id,
          name: std.fullName,
          email: std.email,
          role: 'Student',
          admissionNo: std.admissionNo,
          department: std.department,
          course: std.course,
          year: std.year,
          phone: std.phone,
          avatarUrl: std.passportPhoto,
          memberSince: std.memberSince,
          status: 'Active',
        });
      } else {
        setCurrentUser({
          id: 'std-user',
          name: 'Student Member',
          email: 'student@rysa.edu',
          role: 'Student',
          admissionNo: 'RLMS-STD-001',
          department: 'Academic Affairs',
          course: 'General Studies',
          year: 'Year 1',
          memberSince: '2025-01-01',
          status: 'Active',
        });
      }
    }
    addAuditLog('ROLE_SWITCH', `Switched view mode to ${role}`);
  };

  const updateSettings = async (newSettings: Partial<LibrarySettings>) => {
    const updated = { ...store.settings, ...newSettings };
    setStore((prev: any) => ({
      ...prev,
      settings: updated,
    }));
    try {
      await setDoc(doc(db, 'settings', 'config'), updated, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/config');
    }
    addAuditLog('SETTINGS_UPDATE', 'Updated library operational parameters');
  };

  const addAuditLog = (action: string, details: string) => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      action,
      details,
      ipAddress: '127.0.0.1',
    };
    setStore((prev: any) => ({
      ...prev,
      auditLogs: [newLog, ...prev.auditLogs],
    }));
  };

  const addBook = (bookData: Omit<Book, 'id' | 'addedAt' | 'borrowingCount'>): Book => {
    const id = `bk-${Date.now()}`;
    const newBook: Book = {
      ...bookData,
      id,
      addedAt: new Date().toISOString().split('T')[0],
      borrowingCount: 0,
      rating: 5.0,
    };

    setStore((prev: any) => {
      const updatedCategories = prev.categories.map((cat: Category) =>
        cat.name === newBook.category ? { ...cat, bookCount: cat.bookCount + 1 } : cat
      );
      return {
        ...prev,
        books: [newBook, ...prev.books],
        categories: updatedCategories,
      };
    });

    setDoc(doc(db, 'books', newBook.id), newBook).catch(err =>
      handleFirestoreError(err, OperationType.WRITE, `books/${newBook.id}`)
    );

    addAuditLog('ADD_BOOK', `Added new book: "${newBook.title}" (ISBN: ${newBook.isbn})`);
    return newBook;
  };

  const updateBook = (id: string, updates: Partial<Book>) => {
    setStore((prev: any) => ({
      ...prev,
      books: prev.books.map((b: Book) => (b.id === id ? { ...b, ...updates } : b)),
    }));
    updateDoc(doc(db, 'books', id), updates).catch(err =>
      handleFirestoreError(err, OperationType.UPDATE, `books/${id}`)
    );
    addAuditLog('UPDATE_BOOK', `Updated book details for ID: ${id}`);
  };

  const deleteBook = (id: string) => {
    const targetBook = store.books.find((b: Book) => b.id === id);
    setStore((prev: any) => ({
      ...prev,
      books: prev.books.filter((b: Book) => b.id !== id),
    }));
    deleteDoc(doc(db, 'books', id)).catch(err =>
      handleFirestoreError(err, OperationType.DELETE, `books/${id}`)
    );
    addAuditLog('DELETE_BOOK', `Deleted book "${targetBook?.title || id}"`);
  };

  const addStudent = (
    studentData: Omit<
      Student,
      'id' | 'memberSince' | 'booksBorrowedCount' | 'outstandingFines' | 'readingPoints' | 'achievements'
    > & { membershipNo?: string }
  ): Student => {
    const id = `std-${Date.now()}`;
    const generatedMembershipNo = studentData.membershipNo || generateNextMembershipNo(store.students, store.settings);
    const barcode = studentData.barcode || `BC-${generatedMembershipNo.replace(/[^A-Z0-9]/gi, '')}`;
    const qrCode = studentData.qrCode || `QR-${generatedMembershipNo}`;

    const newStudent: Student = {
      ...studentData,
      id,
      membershipNo: generatedMembershipNo,
      barcode,
      qrCode,
      memberSince: new Date().toISOString().split('T')[0],
      booksBorrowedCount: 0,
      outstandingFines: 0,
      readingPoints: 10,
      achievements: ['New Member'],
    };

    setStore((prev: any) => ({
      ...prev,
      students: [newStudent, ...prev.students],
    }));

    addAuditLog(
      'REGISTER_STUDENT',
      `Registered student ${newStudent.fullName} (Membership No: ${newStudent.membershipNo}, Adm: ${newStudent.admissionNo})`
    );
    return newStudent;
  };

  const updateStudent = (id: string, updates: Partial<Student>) => {
    setStore((prev: any) => ({
      ...prev,
      students: prev.students.map((s: Student) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    addAuditLog('UPDATE_STUDENT', `Updated profile for student ID: ${id}`);
  };

  const addStaff = (staffData: Omit<Staff, 'id'>): Staff => {
    const newStaff: Staff = {
      ...staffData,
      id: `stf-${Date.now()}`,
    };
    setStore((prev: any) => ({
      ...prev,
      staff: [newStaff, ...prev.staff],
    }));
    addAuditLog('ADD_STAFF', `Registered staff member ${newStaff.fullName} (${newStaff.staffNo}) as ${newStaff.role}`);
    return newStaff;
  };

  const updateStaff = (id: string, updates: Partial<Staff>) => {
    setStore((prev: any) => ({
      ...prev,
      staff: prev.staff.map((s: Staff) => (s.id === id ? { ...s, ...updates } : s)),
    }));
    addAuditLog('UPDATE_STAFF', `Updated staff record ID: ${id}`);
  };

  const deleteStaff = (id: string) => {
    setStore((prev: any) => ({
      ...prev,
      staff: prev.staff.filter((s: Staff) => s.id !== id),
    }));
    addAuditLog('DELETE_STAFF', `Removed staff account ID: ${id}`);
  };

  const issueBook = (studentId: string, bookId: string, notes?: string) => {
    const student = store.students.find(
      (s: Student) =>
        s.id === studentId ||
        s.membershipNo === studentId ||
        s.admissionNo === studentId ||
        s.qrCode === studentId ||
        (s.barcode && s.barcode === studentId) ||
        (s.nationalId && s.nationalId === studentId) ||
        (s.phone && s.phone === studentId)
    );
    const book = store.books.find((b: Book) => b.id === bookId || b.isbn === bookId || b.barcode === bookId || b.qrCode === bookId);

    if (!student) {
      return { success: false, message: 'Student record not found.' };
    }
    if (!book) {
      return { success: false, message: 'Book title/barcode not found.' };
    }
    if (student.status === 'Blocked') {
      return { success: false, message: `Student account is blocked due to excessive fines (KES ${student.outstandingFines}).` };
    }
    if (student.booksBorrowedCount >= store.settings.maxBooksPerStudent) {
      return {
        success: false,
        message: `Student has reached maximum allowed limit of ${store.settings.maxBooksPerStudent} borrowed books.`,
      };
    }
    if (book.availableCopies <= 0) {
      return { success: false, message: 'No physical copies available for borrowing right now.' };
    }

    // Check duplicate
    const activeBorrowing = store.borrowings.find(
      (b: Borrowing) => b.studentId === student.id && b.bookId === book.id && (b.status === 'Active' || b.status === 'Overdue')
    );
    if (activeBorrowing) {
      return { success: false, message: 'Student already has an active borrow record for this exact title.' };
    }

    const now = new Date();
    const issueDate = now.toISOString().split('T')[0];
    const dueDateObj = new Date();
    dueDateObj.setDate(now.getDate() + store.settings.borrowDurationDays);
    const dueDate = dueDateObj.toISOString().split('T')[0];

    const newBorrowing: Borrowing = {
      id: `bor-${Date.now()}`,
      bookId: book.id,
      bookTitle: book.title,
      bookIsbn: book.isbn,
      bookCover: book.coverUrl,
      studentId: student.id,
      studentName: student.fullName,
      studentAdmissionNo: student.admissionNo,
      issueDate,
      dueDate,
      status: 'Active',
      issuedBy: currentUser.name,
      fineAmount: 0,
      isFinePaid: true,
      notes: notes || 'Standard issue',
    };

    setStore((prev: any) => ({
      ...prev,
      borrowings: [newBorrowing, ...prev.borrowings],
      books: prev.books.map((b: Book) =>
        b.id === book.id
          ? {
              ...b,
              availableCopies: b.availableCopies - 1,
              status: b.availableCopies - 1 === 0 ? 'Borrowed' : 'Available',
              borrowingCount: b.borrowingCount + 1,
            }
          : b
      ),
      students: prev.students.map((s: Student) =>
        s.id === student.id ? { ...s, booksBorrowedCount: s.booksBorrowedCount + 1, readingPoints: s.readingPoints + 15 } : s
      ),
    }));

    addAuditLog('ISSUE_BOOK', `Issued "${book.title}" to ${student.fullName} (${student.admissionNo}). Due: ${dueDate}`);
    return { success: true, message: `Successfully issued "${book.title}" to ${student.fullName}! Due date: ${dueDate}`, borrowing: newBorrowing };
  };

  const returnBook = (borrowingId: string, bookCondition: BookCondition = 'Good') => {
    const borrowing = store.borrowings.find((b: Borrowing) => b.id === borrowingId || b.bookIsbn === borrowingId);
    if (!borrowing) {
      return { success: false, message: 'Borrowing transaction not found.' };
    }
    if (borrowing.status === 'Returned') {
      return { success: false, message: 'This book has already been returned.' };
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const todayDate = new Date();
    const dueDateObj = new Date(borrowing.dueDate);

    let fineCalculated = 0;
    if (todayDate > dueDateObj) {
      const diffTime = Math.abs(todayDate.getTime() - dueDateObj.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      fineCalculated = diffDays * store.settings.dailyFineRate;
    }

    let newFineObj: Fine | null = null;
    if (fineCalculated > 0) {
      newFineObj = {
        id: `fn-${Date.now()}`,
        borrowingId: borrowing.id,
        studentId: borrowing.studentId,
        studentName: borrowing.studentName,
        bookTitle: borrowing.bookTitle,
        amount: fineCalculated,
        reason: 'Overdue',
        dateAssigned: todayStr,
        isPaid: false,
      };
    }

    setStore((prev: any) => {
      const updatedBorrowings = prev.borrowings.map((b: Borrowing) =>
        b.id === borrowing.id
          ? {
              ...b,
              returnDate: todayStr,
              status: 'Returned' as const,
              fineAmount: fineCalculated,
              isFinePaid: fineCalculated === 0,
            }
          : b
      );

      const updatedBooks = prev.books.map((bk: Book) =>
        bk.id === borrowing.bookId
          ? {
              ...bk,
              availableCopies: bk.availableCopies + 1,
              status: 'Available' as const,
              condition: bookCondition,
            }
          : bk
      );

      const updatedStudents = prev.students.map((st: Student) =>
        st.id === borrowing.studentId
          ? {
              ...st,
              booksBorrowedCount: Math.max(0, st.booksBorrowedCount - 1),
              outstandingFines: st.outstandingFines + fineCalculated,
            }
          : st
      );

      return {
        ...prev,
        borrowings: updatedBorrowings,
        books: updatedBooks,
        students: updatedStudents,
        fines: newFineObj ? [newFineObj, ...prev.fines] : prev.fines,
      };
    });

    addAuditLog('RETURN_BOOK', `Processed return of "${borrowing.bookTitle}" from ${borrowing.studentName}. Fine accrued: $${fineCalculated.toFixed(2)}`);
    return {
      success: true,
      message: `Returned "${borrowing.bookTitle}" successfully! ${fineCalculated > 0 ? `Late fine assessed: $${fineCalculated.toFixed(2)}` : 'No overdue fines.'}`,
      fineAmount: fineCalculated,
    };
  };

  const reserveBook = (studentId: string, bookId: string) => {
    const student = store.students.find((s: Student) => s.id === studentId);
    const book = store.books.find((b: Book) => b.id === bookId);

    if (!student || !book) {
      return { success: false, message: 'Invalid student or book selection.' };
    }

    const existingRes = store.reservations.find((r: Reservation) => r.studentId === studentId && r.bookId === bookId && r.status === 'Pending');
    if (existingRes) {
      return { success: false, message: 'You already have an active pending reservation for this book.' };
    }

    const now = new Date();
    const expiry = new Date();
    expiry.setDate(now.getDate() + 7);

    const queuePos = store.reservations.filter((r: Reservation) => r.bookId === bookId && r.status === 'Pending').length + 1;

    const newRes: Reservation = {
      id: `res-${Date.now()}`,
      bookId: book.id,
      bookTitle: book.title,
      studentId: student.id,
      studentName: student.fullName,
      reservedAt: now.toISOString().split('T')[0],
      expiresAt: expiry.toISOString().split('T')[0],
      status: 'Pending',
      queuePosition: queuePos,
    };

    setStore((prev: any) => ({
      ...prev,
      reservations: [newRes, ...prev.reservations],
    }));

    addAuditLog('RESERVE_BOOK', `Placed reservation queue #${queuePos} for "${book.title}" by ${student.fullName}`);
    return { success: true, message: `Reserved "${book.title}"! Queue position: #${queuePos}` };
  };

  const cancelReservation = (id: string) => {
    setStore((prev: any) => ({
      ...prev,
      reservations: prev.reservations.map((r: Reservation) => (r.id === id ? { ...r, status: 'Cancelled' as const } : r)),
    }));
  };

  const payFine = (fineId: string, method: 'Cash' | 'Card' | 'M-Pesa' | 'Waived') => {
    const fine = store.fines.find((f: Fine) => f.id === fineId);
    if (!fine) return;

    const receiptNo = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    setStore((prev: any) => ({
      ...prev,
      fines: prev.fines.map((f: Fine) =>
        f.id === fineId
          ? {
              ...f,
              isPaid: true,
              paidAt: new Date().toISOString().split('T')[0],
              paymentMethod: method,
              receiptNo,
            }
          : f
      ),
      students: prev.students.map((s: Student) =>
        s.id === fine.studentId ? { ...s, outstandingFines: Math.max(0, s.outstandingFines - fine.amount) } : s
      ),
    }));

    addAuditLog('PAY_FINE', `Recorded $${fine.amount.toFixed(2)} fine payment (${method}) for student ${fine.studentName}. Receipt: ${receiptNo}`);
  };

  const addCategory = (catData: Omit<Category, 'id' | 'bookCount'>) => {
    const newCat: Category = {
      ...catData,
      id: `cat-${Date.now()}`,
      bookCount: 0,
    };
    setStore((prev: any) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
    addAuditLog('ADD_CATEGORY', `Created new library category "${newCat.name}"`);
  };

  const markNotificationRead = (id: string) => {
    setStore((prev: any) => ({
      ...prev,
      notifications: prev.notifications.map((n: NotificationItem) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  };

  const recordAttendanceScan = (
    scannedValue: string
  ): { success: boolean; message: string; type: 'entry' | 'exit'; log?: AttendanceLog } => {
    const term = scannedValue.trim();
    if (!term) {
      return {
        success: false,
        message: 'Please scan or enter a valid Library Membership Number, Admission Number, or QR/Barcode.',
        type: 'entry',
      };
    }

    const student = (store.students || []).find(
      (s: Student) =>
        (s.membershipNo && s.membershipNo.toLowerCase() === term.toLowerCase()) ||
        s.admissionNo.toLowerCase() === term.toLowerCase() ||
        (s.qrCode && s.qrCode.toLowerCase() === term.toLowerCase()) ||
        (s.barcode && s.barcode.toLowerCase() === term.toLowerCase()) ||
        (s.nationalId && s.nationalId.toLowerCase() === term.toLowerCase()) ||
        (s.phone && s.phone.toLowerCase() === term.toLowerCase()) ||
        s.fullName.toLowerCase() === term.toLowerCase()
    );

    if (!student) {
      return {
        success: false,
        message: `No student record found matching "${term}". Please verify the Library Membership Number or register the student.`,
        type: 'entry',
      };
    }

    if (student.status === 'Blocked') {
      return {
        success: false,
        message: `Access Denied: Student account for ${student.fullName} (${student.membershipNo || student.admissionNo}) is Blocked/Suspended.`,
        type: 'entry',
      };
    }

    const currentLogs: AttendanceLog[] = store.attendanceLogs || [];
    const activeLog = currentLogs.find((l) => l.studentId === student.id && l.status === 'Inside Library');

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const todayStr = now.toISOString().split('T')[0];

    if (activeLog) {
      // Exit process
      const exitTimestamp = Date.now();
      const diffMs = exitTimestamp - activeLog.entryTimestamp;
      const totalMinutes = Math.max(1, Math.round(diffMs / 60000));
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      const durationFormatted =
        hours > 0
          ? `${hours} hour${hours > 1 ? 's' : ''} ${mins} minute${mins !== 1 ? 's' : ''}`
          : `${mins} minute${mins !== 1 ? 's' : ''}`;

      const updatedLog: AttendanceLog = {
        ...activeLog,
        exitTime: timeStr,
        exitTimestamp,
        durationMinutes: totalMinutes,
        durationFormatted,
        status: 'Completed',
      };

      setStore((prev: any) => ({
        ...prev,
        attendanceLogs: (prev.attendanceLogs || []).map((l: AttendanceLog) => (l.id === activeLog.id ? updatedLog : l)),
      }));

      addAuditLog(
        'ATTENDANCE_EXIT',
        `Exit recorded for ${student.fullName} (${student.membershipNo || student.admissionNo}). Time in library: ${durationFormatted}`
      );

      return {
        success: true,
        message: `Goodbye, ${student.fullName}. Exit recorded successfully. You spent ${durationFormatted} in the library today.`,
        type: 'exit',
        log: updatedLog,
      };
    } else {
      // Entry process
      const newLog: AttendanceLog = {
        id: `att-${Date.now()}`,
        studentId: student.id,
        membershipNo: student.membershipNo || student.admissionNo,
        admissionNo: student.admissionNo,
        studentName: student.fullName,
        passportPhoto: student.passportPhoto,
        department: student.department,
        course: student.course,
        entryDate: todayStr,
        entryTime: timeStr,
        entryTimestamp: Date.now(),
        status: 'Inside Library',
        recordedBy: currentUser.name || 'Librarian',
      };

      setStore((prev: any) => ({
        ...prev,
        attendanceLogs: [newLog, ...(prev.attendanceLogs || [])],
      }));

      addAuditLog(
        'ATTENDANCE_ENTRY',
        `Entry recorded for ${student.fullName} (${student.membershipNo || student.admissionNo})`
      );

      return {
        success: true,
        message: `Welcome, ${student.fullName}. Entry recorded successfully.`,
        type: 'entry',
        log: newLog,
      };
    }
  };

  const checkoutStudentManual = (attendanceId: string): { success: boolean; message: string } => {
    const log = (store.attendanceLogs || []).find((l: AttendanceLog) => l.id === attendanceId);
    if (!log || log.status !== 'Inside Library') {
      return { success: false, message: 'Active attendance record not found.' };
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const exitTimestamp = Date.now();
    const diffMs = exitTimestamp - log.entryTimestamp;
    const totalMinutes = Math.max(1, Math.round(diffMs / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const durationFormatted =
      hours > 0
        ? `${hours} hour${hours > 1 ? 's' : ''} ${mins} minute${mins !== 1 ? 's' : ''}`
        : `${mins} minute${mins !== 1 ? 's' : ''}`;

    const updatedLog: AttendanceLog = {
      ...log,
      exitTime: timeStr,
      exitTimestamp,
      durationMinutes: totalMinutes,
      durationFormatted,
      status: 'Completed',
    };

    setStore((prev: any) => ({
      ...prev,
      attendanceLogs: (prev.attendanceLogs || []).map((l: AttendanceLog) => (l.id === attendanceId ? updatedLog : l)),
    }));

    addAuditLog('ATTENDANCE_MANUAL_EXIT', `Manual exit checked out for ${log.studentName} (${log.membershipNo})`);

    return { success: true, message: `Checked out ${log.studentName}. Total duration: ${durationFormatted}` };
  };

  const resetToDefaults = async () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.clear();
    setStore({
      settings: initialSettings,
      books: initialBooks,
      students: initialStudents,
      staff: initialStaff,
      borrowings: initialBorrowings,
      reservations: initialReservations,
      fines: initialFines,
      categories: initialCategories,
      shelves: initialShelves,
      auditLogs: initialAuditLogs,
      notifications: initialNotifications,
      attendanceLogs: initialAttendanceLogs,
    });

    try {
      const collectionsToClear = [
        'books',
        'categories',
        'students',
        'borrowings',
        'reservations',
        'fines',
        'shelves',
        'auditLogs',
        'notifications',
        'attendanceLogs',
      ];
      for (const colName of collectionsToClear) {
        try {
          const snap = await getDocs(collection(db, colName));
          if (!snap.empty) {
            const batch = writeBatch(db);
            snap.docs.forEach((d) => batch.delete(d.ref));
            await batch.commit();
          }
        } catch (err) {
          console.warn(`Could not clear collection ${colName}:`, err);
        }
      }

      try {
        const staffSnap = await getDocs(collection(db, 'staff'));
        if (!staffSnap.empty) {
          const batch = writeBatch(db);
          staffSnap.docs.forEach((d) => batch.delete(d.ref));
          initialStaff.forEach((s) => batch.set(doc(db, 'staff', s.id), s));
          await batch.commit();
        }
      } catch (err) {
        console.warn('Could not clear staff collection:', err);
      }

      await setDoc(doc(db, 'settings', 'config'), initialSettings);
    } catch (e) {
      console.error('Error wiping Firestore data:', e);
    }
  };

  const exportDatabaseJSON = () => {
    return JSON.stringify(store, null, 2);
  };

  const importDatabaseJSON = (jsonStr: string): boolean => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.books && parsed.students && parsed.settings) {
        setStore(parsed);
        addAuditLog('RESTORE_BACKUP', 'Restored complete database from backup JSON file');
        return true;
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  };

  return (
    <LibraryContext.Provider
      value={{
        currentUser,
        firebaseUser,
        signInWithGoogle,
        logoutFirebase,
        isFirebaseConnected,
        switchUserRole,
        settings: store.settings,
        updateSettings,
        books: store.books,
        addBook,
        updateBook,
        deleteBook,
        students: store.students,
        addStudent,
        updateStudent,
        staff: store.staff,
        addStaff,
        updateStaff,
        deleteStaff,
        borrowings: store.borrowings,
        issueBook,
        returnBook,
        reservations: store.reservations,
        reserveBook,
        cancelReservation,
        fines: store.fines,
        payFine,
        categories: store.categories,
        addCategory,
        shelves: store.shelves,
        auditLogs: store.auditLogs,
        addAuditLog,
        notifications: store.notifications,
        markNotificationRead,
        attendanceLogs: store.attendanceLogs || [],
        recordAttendanceScan,
        checkoutStudentManual,
        commandPaletteOpen,
        setCommandPaletteOpen,
        activeView,
        setActiveView,
        quickIssueModalOpen,
        setQuickIssueModalOpen,
        quickReturnModalOpen,
        setQuickReturnModalOpen,
        aiAssistantOpen,
        setAiAssistantOpen,
        resetToDefaults,
        exportDatabaseJSON,
        importDatabaseJSON,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
};

export const useLibrary = () => {
  const context = useContext(LibraryContext);
  if (!context) {
    throw new Error('useLibrary must be used within a LibraryProvider');
  }
  return context;
};
