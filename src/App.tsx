/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';

export default function App() {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Check if puter is available
    if (typeof window !== 'undefined' && (window as any).puter) {
      const puter = (window as any).puter;
      setIsSignedIn(puter.auth.isSignedIn());
      if (puter.auth.isSignedIn()) {
        puter.auth.getUser().then((u: any) => setUser(u));
      }
    }
  }, []);

  const handleSignIn = async () => {
    if ((window as any).puter) {
      await (window as any).puter.auth.signIn();
      setIsSignedIn(true);
      const u = await (window as any).puter.auth.getUser();
      setUser(u);
    }
  };

  const handleSignOut = () => {
    if ((window as any).puter) {
      (window as any).puter.auth.signOut();
      setIsSignedIn(false);
      setUser(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full text-center">
        <h1 className="text-2xl font-bold mb-4 text-gray-800">Puter.js Entegrasyonu</h1>
        
        {typeof (window as any).puter === 'undefined' ? (
          <p className="text-red-500">Puter.js yüklenemedi. Lütfen internet bağlantınızı kontrol edin.</p>
        ) : !isSignedIn ? (
          <div>
            <p className="text-gray-600 mb-6">Devam etmek için Puter hesabı ile giriş yapın.</p>
            <button 
              onClick={handleSignIn}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors w-full"
            >
              Puter ile Giriş Yap
            </button>
          </div>
        ) : (
          <div>
            <p className="text-green-600 font-medium mb-2">Başarıyla giriş yapıldı!</p>
            {user && <p className="text-gray-700 mb-6">Merhaba, {user.username}</p>}
            <button 
              onClick={handleSignOut}
              className="bg-red-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-red-600 transition-colors w-full"
            >
              Çıkış Yap
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
