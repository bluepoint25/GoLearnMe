// Cliente mínimo de Amazon Cognito User Pools usando su API JSON (sin dependencias).
import { config } from './config';

const STORAGE_KEY = 'glm-session';
const region = () => config.userPoolId.split('_')[0] || 'us-east-1';

async function cognito(action, payload) {
  if (!config.userPoolId || !config.clientId) {
    throw new Error('Falta configurar Amazon Cognito (VITE_USER_POOL_ID / VITE_USER_POOL_CLIENT_ID)');
  }
  const res = await fetch(`https://cognito-idp.${region()}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw translate(data);
  return data;
}

function translate(err) {
  const code = (err.__type || '').split('#').pop();
  const map = {
    UsernameExistsException: 'Ya existe una cuenta con ese correo.',
    NotAuthorizedException: 'Correo o contraseña incorrectos.',
    UserNotFoundException: 'Correo o contraseña incorrectos.',
    InvalidPasswordException: 'La contraseña debe tener al menos 8 caracteres, una minúscula y un número.',
    InvalidParameterException: 'Revisa los datos ingresados.',
    LimitExceededException: 'Demasiados intentos, espera unos minutos.',
    TooManyRequestsException: 'Demasiados intentos, espera unos minutos.',
  };
  return new Error(map[code] || err.message || 'Ocurrió un error');
}

const decode = (jwt) => {
  try {
    const part = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(escape(atob(part))));
  } catch {
    return {};
  }
};

const load = () => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null; } catch { return null; }
};

const store = (auth, previous = {}) => {
  const session = {
    idToken: auth.IdToken,
    accessToken: auth.AccessToken,
    refreshToken: auth.RefreshToken || previous.refreshToken,
    expiresAt: decode(auth.IdToken).exp * 1000,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  return session;
};

export async function signUp({ name, email, password }) {
  return cognito('SignUp', {
    ClientId: config.clientId,
    Username: email,
    Password: password,
    UserAttributes: [{ Name: 'email', Value: email }, { Name: 'name', Value: name }],
  });
}

export async function signIn(email, password) {
  const data = await cognito('InitiateAuth', {
    ClientId: config.clientId,
    AuthFlow: 'USER_PASSWORD_AUTH',
    AuthParameters: { USERNAME: email, PASSWORD: password },
  });
  if (!data.AuthenticationResult) throw new Error('No se pudo iniciar sesión');
  return store(data.AuthenticationResult);
}

export function signOut() {
  localStorage.removeItem(STORAGE_KEY);
}

let refreshing = null;

/** Devuelve un ID token vigente (renovándolo con el refresh token si venció) o null. */
export async function getIdToken() {
  const session = load();
  if (!session?.idToken) return null;
  if (Date.now() < session.expiresAt - 60_000) return session.idToken;
  if (!session.refreshToken) return null;
  refreshing ||= cognito('InitiateAuth', {
    ClientId: config.clientId,
    AuthFlow: 'REFRESH_TOKEN_AUTH',
    AuthParameters: { REFRESH_TOKEN: session.refreshToken },
  })
    .then((d) => store(d.AuthenticationResult, session).idToken)
    .catch(() => { signOut(); return null; })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function changePassword(oldPassword, newPassword) {
  await getIdToken();
  const session = load();
  if (!session?.accessToken) throw new Error('Debes iniciar sesión');
  await cognito('ChangePassword', {
    AccessToken: session.accessToken,
    PreviousPassword: oldPassword,
    ProposedPassword: newPassword,
  });
}
