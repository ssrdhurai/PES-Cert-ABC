import {
  AdminCadetProgressRow,
  AdminUser,
  AuditLogEntry,
  AuthSession,
  CadetAuthSession,
  CadetProgressData,
  CategoryType,
  ErrorReport,
  InstituteProgressGroup,
  LastAttemptInfo,
  Question,
  ReportIssueType,
} from '../types/simulator';

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'
).replace(/\/$/, '');

const KEYS = {
  CADET_SESSION: 'pes_cadet_session_v1',
  ADMIN_SESSION: 'pes_admin_session_v1',
} as const;

interface StoredAdminAuth {
  token: string;
  session: AuthSession;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data && (data.error || data.detail)) ||
      `Request failed (HTTP ${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

export const pesDataService = {
  // ---------------- QUESTIONS ----------------
  async fetchMergedQuestions(): Promise<Question[]> {
    return apiFetch<Question[]>('/questions');
  },

  // ---------------- CADET AUTH & PROGRESS ----------------
  getCadetSession(): CadetAuthSession | null {
    return readJson<CadetAuthSession | null>(KEYS.CADET_SESSION, null);
  },

  logoutCadet(): void {
    removeKey(KEYS.CADET_SESSION);
  },

  async registerCadet(input: {
    regtNo: string;
    name: string;
    instituteName: string;
    unit: string;
    pin: string;
  }): Promise<CadetAuthSession> {
    const data = await apiFetch<CadetAuthSession>('/cadet/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    writeJson(KEYS.CADET_SESSION, data);
    return data;
  },

  async loginCadet(input: {
    regtNo: string;
    pin: string;
    instituteName?: string;
  }): Promise<CadetAuthSession> {
    const data = await apiFetch<CadetAuthSession>('/cadet/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    writeJson(KEYS.CADET_SESSION, data);
    return data;
  },

  async recordCadetAttempt(questionId: string, selectedIndex: number): Promise<void> {
    const session = this.getCadetSession();
    if (!session) return;
    await apiFetch('/cadet/attempts', {
      method: 'POST',
      token: session.token,
      body: JSON.stringify({ questionId, selectedIndex }),
    });
  },

  async getCadetProgress(): Promise<CadetProgressData> {
    const session = this.getCadetSession();
    if (!session) {
      throw new Error('Cadet session not found.');
    }
    return apiFetch<CadetProgressData>('/cadet/progress', {
      token: session.token,
    });
  },

  async getCadetResume(): Promise<LastAttemptInfo | null> {
    const session = this.getCadetSession();
    if (!session) return null;
    try {
      const data = await apiFetch<{ lastAttempt: LastAttemptInfo | null }>('/cadet/resume', {
        token: session.token,
      });
      return data.lastAttempt ?? null;
    } catch {
      return null;
    }
  },

  // ---------------- ERROR REPORTS ----------------
  async submitErrorReport(
    question: Question,
    issueType: ReportIssueType,
    notes: string
  ): Promise<void> {
    const cadet = this.getCadetSession();
    await apiFetch('/reports', {
      method: 'POST',
      token: cadet?.token,
      body: JSON.stringify({
        questionId: question.id,
        issueType,
        notes,
      }),
    });
  },

  // ---------------- ADMIN AUTH & OPERATIONS ----------------
  getAdminSession(): AuthSession | null {
    const stored = readJson<StoredAdminAuth | null>(KEYS.ADMIN_SESSION, null);
    return stored?.session ?? null;
  },

  getAdminToken(): string {
    const stored = readJson<StoredAdminAuth | null>(KEYS.ADMIN_SESSION, null);
    return stored?.token ?? '';
  },

  logoutAdmin(): void {
    removeKey(KEYS.ADMIN_SESSION);
  },

  async loginAdmin(
    username: string,
    password: string
  ): Promise<{ ok: true; session: AuthSession } | { ok: false; error: string }> {
    try {
      const data = await apiFetch<StoredAdminAuth>('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      writeJson(KEYS.ADMIN_SESSION, data);
      return { ok: true, session: data.session };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Login failed.',
      };
    }
  },

  async getAdminCadetProgress(filters: {
    search?: string;
    institute?: string;
    category?: string;
    subject?: string;
    chapter?: string;
  }): Promise<{
    scope: 'ALL' | CategoryType;
    cadets: AdminCadetProgressRow[];
    institutes: InstituteProgressGroup[];
  }> {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.institute && filters.institute !== 'ALL') params.set('institute', filters.institute);
    if (filters.category && filters.category !== 'ALL') params.set('category', filters.category);
    if (filters.subject && filters.subject !== 'ALL') params.set('subject', filters.subject);
    if (filters.chapter && filters.chapter !== 'ALL') params.set('chapter', filters.chapter);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return apiFetch(`/admin/progress${qs}`, {
      token: this.getAdminToken(),
    });
  },

  async exportAdminProgressCsv(filters: {
    search?: string;
    institute?: string;
    category?: string;
    subject?: string;
    chapter?: string;
  }): Promise<void> {
    const params = new URLSearchParams();
    if (filters.search) params.set('search', filters.search);
    if (filters.institute && filters.institute !== 'ALL') params.set('institute', filters.institute);
    if (filters.category && filters.category !== 'ALL') params.set('category', filters.category);
    if (filters.subject && filters.subject !== 'ALL') params.set('subject', filters.subject);
    if (filters.chapter && filters.chapter !== 'ALL') params.set('chapter', filters.chapter);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/admin/progress/export-csv${qs}`, {
      headers: {
        Authorization: `Bearer ${this.getAdminToken()}`,
      },
    });
    if (!res.ok) {
      throw new Error(`Export failed (HTTP ${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pes_cadet_progress.csv';
    a.click();
    URL.revokeObjectURL(url);
  },

  async clearAllCadetProgress(
    mode: 'progress_only' | 'full_accounts'
  ): Promise<{
    mode: string;
    cadetsDeleted: number;
    attemptsDeleted: number;
  }> {
    return apiFetch('/admin/progress/clear', {
      method: 'POST',
      token: this.getAdminToken(),
      body: JSON.stringify({ mode }),
    });
  },

  async clearSingleCadet(
    cadetId: number,
    mode: 'progress_only' | 'full_account'
  ): Promise<{
    mode: string;
    regtNo: string;
    attemptsDeleted: number;
    accountDeleted: boolean;
  }> {
    return apiFetch(`/admin/cadets/${cadetId}/clear`, {
      method: 'POST',
      token: this.getAdminToken(),
      body: JSON.stringify({ mode }),
    });
  },

  async upsertQuestion(question: Question, isNew: boolean): Promise<Question> {
    if (isNew) {
      return apiFetch<Question>('/admin/questions', {
        method: 'POST',
        token: this.getAdminToken(),
        body: JSON.stringify(question),
      });
    }
    return apiFetch<Question>(`/admin/questions/${encodeURIComponent(question.id)}`, {
      method: 'PUT',
      token: this.getAdminToken(),
      body: JSON.stringify(question),
    });
  },

  async deleteQuestion(question: Question): Promise<void> {
    await apiFetch(`/admin/questions/${encodeURIComponent(question.id)}`, {
      method: 'DELETE',
      token: this.getAdminToken(),
    });
  },

  async getErrorReports(): Promise<ErrorReport[]> {
    return apiFetch<ErrorReport[]>('/admin/reports', {
      token: this.getAdminToken(),
    });
  },

  async resolveErrorReport(reportId: string): Promise<void> {
    await apiFetch(`/admin/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      token: this.getAdminToken(),
    });
  },

  async getAdminUsers(): Promise<AdminUser[]> {
    return apiFetch<AdminUser[]>('/admin/users', {
      token: this.getAdminToken(),
    });
  },

  async createAdminUser(input: {
    username: string;
    password: string;
    displayName: string;
  }): Promise<AdminUser> {
    return apiFetch<AdminUser>('/admin/users', {
      method: 'POST',
      token: this.getAdminToken(),
      body: JSON.stringify(input),
    });
  },

  async toggleAdminActive(userId: string): Promise<void> {
    await apiFetch(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      token: this.getAdminToken(),
    });
  },

  async deleteAdminUser(userId: string): Promise<void> {
    await apiFetch(`/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      token: this.getAdminToken(),
    });
  },

  async getAuditLogs(): Promise<AuditLogEntry[]> {
    return apiFetch<AuditLogEntry[]>('/admin/audit-logs', {
      token: this.getAdminToken(),
    });
  },

  // ---------------- PORTAL BRANDING (CENTER LOGO) ----------------
  async getCenterLogo(): Promise<string> {
    try {
      const data = await apiFetch<{ centerLogoUrl: string }>('/settings/logo');
      return data.centerLogoUrl || '/assets/logo.png';
    } catch {
      return '/assets/logo.png';
    }
  },

  async updateCenterLogo(centerLogoData: string): Promise<string> {
    const data = await apiFetch<{ centerLogoUrl: string }>('/admin/settings/logo', {
      method: 'POST',
      token: this.getAdminToken(),
      body: JSON.stringify({ centerLogoData }),
    });
    return data.centerLogoUrl || '/assets/logo.png';
  },
};
