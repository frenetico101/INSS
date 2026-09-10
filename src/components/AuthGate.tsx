import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import AppUpdateBridge from './AppUpdateBridge';
import {
  loadAccountProgress,
  normalizeAccountProgress,
  saveAccountProgress,
  type AccountProgressData,
} from '../lib/accountProgress';

const StudyApp = lazy(() => import('../App'));

const API_ENDPOINT = '/api/cloud';
const SESSION_STORAGE_KEY = 'inss_tss_auth_session_v1';

type AuthMode = 'login' | 'register';
type AuthStatus = 'local' | 'checking' | 'anonymous' | 'authenticated' | 'sync-error';

interface SessionUser {
  id: number;
  username: string;
  is_admin: boolean;
}

interface StoredSession {
  token: string;
  user: SessionUser;
}

interface AuthResponse {
  success: boolean;
  token?: string;
  user?: SessionUser;
  error?: string;
}

const readStoredSession = (): StoredSession | null => {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed.token || !parsed.user?.id || !parsed.user.username) return null;
    return parsed as StoredSession;
  } catch {
    return null;
  }
};

const tokenHasNotExpired = (token: string) => {
  try {
    const encodedPayload = token.split('.', 1)[0];
    const normalized = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const payload = JSON.parse(window.atob(padded)) as { exp?: number };
    return typeof payload.exp === 'number' && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
};

const persistSession = (session: StoredSession | null) => {
  if (session) window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  else window.localStorage.removeItem(SESSION_STORAGE_KEY);
};

const LoadingScreen = ({ message = 'Preparando seu ambiente de estudos…' }: { message?: string }) => (
  <main className="auth-loading" aria-live="polite" aria-busy="true">
    <div className="auth-brand-mark" aria-hidden="true">I</div>
    <div className="auth-spinner" aria-hidden="true" />
    <p>{message}</p>
  </main>
);

export default function AuthGate() {
  const initialSession = useMemo(readStoredSession, []);
  const localProgress = useMemo(() => {try{return normalizeAccountProgress(JSON.parse(localStorage.getItem('inss_tss_local_progress_v1') || 'null'));}catch{return normalizeAccountProgress(null);}},[]);
  const [localSaveError,setLocalSaveError] = useState('');
  const saveLocalProgress = useCallback((p:AccountProgressData)=>{try{localStorage.setItem('inss_tss_local_progress_v1',JSON.stringify(p));setLocalSaveError('');}catch{setLocalSaveError('O navegador não conseguiu salvar. Exporte um backup pela tela inicial.');}},[]);
  const [session, setSession] = useState<StoredSession | null>(initialSession);
  const [status, setStatus] = useState<AuthStatus>(initialSession ? 'checking' : 'anonymous');
  const [mode, setMode] = useState<AuthMode>('login');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [progress, setProgress] = useState<AccountProgressData | null>(null);
  const [syncError, setSyncError] = useState('');
  const activeTokenRef = useRef(initialSession?.token ?? '');
  const queuedProgressRef = useRef<AccountProgressData | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const savePromiseRef = useRef<Promise<void> | null>(null);

  const flushQueuedProgress = useCallback((keepalive = false): Promise<void> => {
    if (savePromiseRef.current) return savePromiseRef.current;
    const queued = queuedProgressRef.current;
    const token = activeTokenRef.current;
    if (!queued || !token) return Promise.resolve();

    queuedProgressRef.current = null;
    const task = saveAccountProgress(token, queued, keepalive)
      .then((saved) => {
        setProgress(saved);
        setSyncError('');
      })
      .catch((saveError) => {
        // Preserva na memória a versão mais recente e tenta novamente; nenhum
        // progresso é redirecionado ao localStorage.
        if (!queuedProgressRef.current) queuedProgressRef.current = queued;
        setSyncError(saveError instanceof Error ? saveError.message : 'Falha ao sincronizar seu progresso.');
        if (saveTimerRef.current === null) {
          saveTimerRef.current = window.setTimeout(() => {
            saveTimerRef.current = null;
            void flushQueuedProgress();
          }, 4000);
        }
      })
      .finally(() => {
        savePromiseRef.current = null;
        if (queuedProgressRef.current && saveTimerRef.current === null) {
          saveTimerRef.current = window.setTimeout(() => {
            saveTimerRef.current = null;
            void flushQueuedProgress();
          }, 250);
        }
      });
    savePromiseRef.current = task;
    return task;
  }, []);

  const queueProgressSave = useCallback((nextProgress: AccountProgressData) => {
    queuedProgressRef.current = nextProgress;
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void flushQueuedProgress();
    }, 700);
  }, [flushQueuedProgress]);

  const activateSession = useCallback(async (nextSession: StoredSession) => {
    activeTokenRef.current = nextSession.token;
    const loadedProgress = await loadAccountProgress(nextSession.token);
    persistSession(nextSession);
    setSession(nextSession);
    setProgress(loadedProgress);
    setSyncError('');
    setStatus('authenticated');
  }, []);

  useEffect(() => {
    if (!initialSession) return;
    const controller = new AbortController();

    const verifySession = async () => {
      try {
        const response = await fetch(`${API_ENDPOINT}?action=session`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${initialSession.token}` },
          cache: 'no-store',
          signal: controller.signal,
        });
        const payload = await response.json() as AuthResponse;
        if (!response.ok || !payload.success || !payload.user) {
          persistSession(null);
          setSession(null);
          setStatus('anonymous');
          return;
        }
        const verified = { token: initialSession.token, user: payload.user };
        await activateSession(verified);
      } catch (verificationError) {
        if (controller.signal.aborted) return;
        if (tokenHasNotExpired(initialSession.token)) {
          activeTokenRef.current = initialSession.token;
          setSession(initialSession);
          setSyncError(verificationError instanceof Error
            ? verificationError.message
            : 'Não foi possível carregar o progresso desta conta.');
          setStatus('sync-error');
          return;
        }
        persistSession(null);
        setSession(null);
        setStatus('anonymous');
      }
    };

    void verifySession();
    return () => controller.abort();
  }, [activateSession, initialSession]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_STORAGE_KEY || event.newValue) return;
      activeTokenRef.current = '';
      queuedProgressRef.current = null;
      setProgress(null);
      setSession(null);
      setStatus('anonymous');
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    const flushBeforeLeaving = () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      void flushQueuedProgress(true);
    };
    window.addEventListener('pagehide', flushBeforeLeaving);
    return () => window.removeEventListener('pagehide', flushBeforeLeaving);
  }, [flushQueuedProgress]);

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPassword('');
    setPasswordConfirmation('');
    setError('');
    setNotice('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setError('');
    setNotice('');

    const normalizedLogin = login.trim().toLowerCase();
    if (!normalizedLogin || !password) {
      setError('Informe usuário e senha.');
      return;
    }
    if (mode === 'register' && password !== passwordConfirmation) {
      setError('As senhas digitadas não coincidem.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: mode === 'register' ? 'register' : 'login',
          login: normalizedLogin,
          senha: password,
        }),
      });
      const payload = await response.json() as AuthResponse;
      if (!response.ok || !payload.success || !payload.token || !payload.user) {
        throw new Error(payload.error || 'Não foi possível concluir o acesso.');
      }

      const authenticatedSession = { token: payload.token, user: payload.user };
      persistSession(authenticatedSession);
      setSession(authenticatedSession);
      activeTokenRef.current = authenticatedSession.token;
      setPassword('');
      setPasswordConfirmation('');
      setStatus('checking');
      try {
        await activateSession(authenticatedSession);
      } catch (progressError) {
        setSyncError(progressError instanceof Error
          ? progressError.message
          : 'Não foi possível carregar o progresso desta conta.');
        setStatus('sync-error');
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Falha de conexão. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const finishLogout = () => {
    activeTokenRef.current = '';
    queuedProgressRef.current = null;
    setProgress(null);
    persistSession(null);
    setSession(null);
    setLogin('');
    setPassword('');
    setPasswordConfirmation('');
    setNotice('Sessão encerrada com segurança.');
    setStatus('anonymous');
  };

  const handleLogout = () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setStatus('checking');
    void (async () => {
      // Aguarda uma gravação já iniciada e faz uma última tentativa com o estado
      // mais recente antes de encerrar a conta.
      if (savePromiseRef.current) await savePromiseRef.current;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      const pending = queuedProgressRef.current;
      queuedProgressRef.current = null;
      if (pending && activeTokenRef.current) {
        try {
          await saveAccountProgress(activeTokenRef.current, pending, true);
        } catch {
          // A sessão ainda é encerrada; o último estado confirmado continua seguro.
        }
      }
      finishLogout();
    })();
  };

  const retryProgressSync = async () => {
    if (!session) return;
    setStatus('checking');
    try {
      await activateSession(session);
    } catch (progressError) {
      setSyncError(progressError instanceof Error
        ? progressError.message
        : 'Não foi possível carregar o progresso desta conta.');
      setStatus('sync-error');
    }
  };

  if (status === 'local') return <Suspense fallback={<LoadingScreen/>}><AppUpdateBridge>{localSaveError && <p role="alert" className="bg-amber-100 p-3">{localSaveError}</p>}<StudyApp authenticatedUser={{id:-1,username:'Estudo local',is_admin:false}} initialProgress={localProgress} onProgressChange={saveLocalProgress} onLogout={()=>window.location.reload()}/></AppUpdateBridge></Suspense>;

  if (status === 'checking') return <LoadingScreen message="Carregando seu progresso do sua conta…" />;

  if (status === 'sync-error' && session) {
    return (
      <main className="auth-loading" aria-live="polite">
        <div className="auth-brand-mark" aria-hidden="true">I</div>
        <h1>Não foi possível abrir seu progresso</h1>
        <p>{syncError || 'Verifique a conexão com o sua conta e tente novamente.'}</p>
        <button className="auth-submit" type="button" onClick={() => void retryProgressSync()}>
          Tentar novamente
        </button>
        <button className="auth-security-note" type="button" onClick={finishLogout}>
          Sair desta conta
        </button>
      </main>
    );
  }

  if (status === 'authenticated' && session && progress) {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <AppUpdateBridge>
          <StudyApp
            authenticatedUser={session.user}
            initialProgress={progress}
            onProgressChange={queueProgressSave}
            onLogout={handleLogout}
          />
        </AppUpdateBridge>
      </Suspense>
    );
  }

  return (
    <main className="auth-page">
      <section className="auth-intro" aria-labelledby="auth-title">
        <button className="auth-submit" type="button" onClick={()=>setStatus('local')}>Começar neste dispositivo</button>
        <p className="text-sm mt-3">Questões, simulados e revisões funcionam sem cadastro. O progresso fica neste navegador; exporte backups pela tela inicial. Entre com sua conta para sincronizar.</p>
        <div className="auth-brand">
          <span className="auth-brand-mark" aria-hidden="true">I</span>
          <span>INSS <strong>Técnico do Seguro Social</strong></span>
        </div>
        <p className="auth-kicker">Preparação direcionada • Técnico do Seguro Social</p>
        <h1 id="auth-title">Seu estudo estratégico, protegido e sincronizado.</h1>
        <p className="auth-description">
          Acesse 1.170 versões de questões, 12 simulados e a Central de Estudos para Técnico do Seguro Social.
        </p>
        <ul className="auth-benefits">
          <li><span aria-hidden="true">✓</span> Conteúdo focado no edital do Técnico do Seguro Social</li>
          <li><span aria-hidden="true">✓</span> Progresso sincronizado entre computador, notebook e celular</li>
          <li><span aria-hidden="true">✓</span> Conta e histórico protegidos no sua conta já conectado</li>
        </ul>
      </section>

      <section className="auth-card" aria-label={mode === 'login' ? 'Entrar no sistema' : 'Cadastrar usuário'}>
        <div className="auth-tabs" role="tablist" aria-label="Tipo de acesso">
          <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')}>
            Entrar
          </button>
          <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => changeMode('register')}>
            Cadastrar usuário
          </button>
        </div>

        <div className="auth-card-heading">
          <p>{mode === 'login' ? 'Bem-vindo de volta' : 'Crie seu acesso'}</p>
          <h2>{mode === 'login' ? 'Entre para continuar' : 'Cadastre-se em poucos segundos'}</h2>
          <span>{mode === 'login' ? 'Use seu usuário e sua senha.' : 'O usuário deve ter de 3 a 32 caracteres.'}</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="auth-login">Usuário</label>
          <input
            id="auth-login"
            name="username"
            value={login}
            onChange={(event) => setLogin(event.target.value)}
            autoComplete="username"
            inputMode="text"
            minLength={3}
            maxLength={32}
            pattern="[A-Za-z0-9._-]+"
            placeholder="seu.usuario"
            required
            autoFocus
          />

          <label htmlFor="auth-password">Senha</label>
          <div className="auth-password-field">
            <input
              id="auth-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={mode === 'register' ? 8 : 1}
              maxLength={128}
              placeholder={mode === 'register' ? 'Mínimo de 8 caracteres' : 'Sua senha'}
              required
            />
            <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          {mode === 'register' && (
            <>
              <label htmlFor="auth-password-confirmation">Confirmar senha</label>
              <input
                id="auth-password-confirmation"
                name="password-confirmation"
                type={showPassword ? 'text' : 'password'}
                value={passwordConfirmation}
                onChange={(event) => setPasswordConfirmation(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                placeholder="Digite a senha novamente"
                required
              />
              <p className="auth-password-rule">Use ao menos uma letra e um número.</p>
            </>
          )}

          <div className="auth-feedback" aria-live="polite">
            {error && <p className="auth-error">{error}</p>}
            {!error && notice && <p className="auth-notice">{notice}</p>}
          </div>

          <button className="auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Aguarde…' : mode === 'login' ? 'Entrar no sistema' : 'Cadastrar e entrar'}
            {!isSubmitting && <span aria-hidden="true">→</span>}
          </button>
        </form>

        <p className="auth-security-note">A senha é protegida no servidor e nunca é incluída no aplicativo.</p>
      </section>
    </main>
  );
}
