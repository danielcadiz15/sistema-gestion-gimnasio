// src/services/auth.service.ts

class AuthService {
  // Hashear contraseña usando Web Crypto API
  async hashPassword(password: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(password + 'gym-salt-2024'); // Agregar salt
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
  }

  // Verificar contraseña
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    const testHash = await this.hashPassword(password);
    return testHash === hash;
  }

  // Generar credenciales WebAuthn para huella digital
  async registerFingerprint(userId: string, userName: string): Promise<any> {
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const credential = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: "Sistema Gimnasio",
            id: window.location.hostname
          },
          user: {
            id: new TextEncoder().encode(userId),
            name: userName,
            displayName: userName
          },
          pubKeyCredParams: [
            { alg: -7, type: "public-key" },
            { alg: -257, type: "public-key" }
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required"
          },
          timeout: 60000,
          attestation: "direct"
        }
      });

      if (credential) {
        // Convertir a formato almacenable
        return {
          credentialId: this.bufferToBase64((credential as any).rawId),
          publicKey: this.bufferToBase64((credential as any).response.publicKey),
          type: credential.type
        };
      }
    } catch (error) {
      console.error('Error registrando huella:', error);
      throw error;
    }
  }

  // Verificar huella digital
  async verifyFingerprint(credentialId: string): Promise<boolean> {
    try {
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const credential = await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: [{
            id: this.base64ToBuffer(credentialId),
            type: 'public-key'
          }],
          userVerification: "required",
          timeout: 60000
        }
      });

      return !!credential;
    } catch (error) {
      console.error('Error verificando huella:', error);
      return false;
    }
  }

  // Verificar soporte de WebAuthn
  async checkBiometricSupport(): Promise<{
    supported: boolean;
    type: 'fingerprint' | 'face' | 'none';
  }> {
    if (!window.PublicKeyCredential) {
      return { supported: false, type: 'none' };
    }

    try {
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (available) {
        // Detectar tipo de biometría (aproximado)
        const userAgent = navigator.userAgent.toLowerCase();
        if (userAgent.includes('iphone') || userAgent.includes('ipad')) {
          return { supported: true, type: 'face' }; // Face ID
        }
        return { supported: true, type: 'fingerprint' };
      }
    } catch (error) {
      console.error('Error checking biometric support:', error);
    }

    return { supported: false, type: 'none' };
  }

  // Utilidades
  private bufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    bytes.forEach(byte => binary += String.fromCharCode(byte));
    return btoa(binary);
  }

  private base64ToBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  // Registrar intento de acceso
  async logAccessAttempt(
    userId: string, 
    method: string, 
    success: boolean,
    device?: string
  ): Promise<void> {
    const attempt = {
      timestamp: new Date().toISOString(),
      method,
      success,
      device: device || navigator.userAgent,
      location: 'gym-main' // Podrías usar geolocalización aquí
    };

    // Aquí deberías actualizar el usuario en Firebase
    console.log('Access attempt:', attempt);
  }
}

const authService = new AuthService();
export default authService;