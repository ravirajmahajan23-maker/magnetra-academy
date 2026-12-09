import { useEffect, useRef, useState } from 'react';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

export default function Turnstile({ siteKey, onToken }) {
  const elementRef = useRef(null);
  const widgetIdRef = useRef(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (!siteKey || !elementRef.current) {
      setStatus('missing');
      onToken('');
      return undefined;
    }

    let cancelled = false;
    const renderWidget = () => {
      if (cancelled || !window.turnstile || !elementRef.current || widgetIdRef.current !== null) return;
      try {
        widgetIdRef.current = window.turnstile.render(elementRef.current, {
          sitekey: siteKey,
          theme: 'dark',
          callback: (token) => { setStatus('ready'); onToken(token); },
          'expired-callback': () => { setStatus('expired'); onToken(''); },
          'error-callback': () => { setStatus('error'); onToken(''); },
        });
        setStatus('ready');
      } catch {
        setStatus('error');
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      let script = document.querySelector(`script[src="${SCRIPT_URL}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = SCRIPT_URL;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      const onLoad = () => renderWidget();
      script.addEventListener('load', onLoad);
      const interval = window.setInterval(() => {
        if (window.turnstile) { window.clearInterval(interval); renderWidget(); }
      }, 250);
      const timeout = window.setTimeout(() => {
        window.clearInterval(interval);
        if (!window.turnstile && !cancelled) setStatus('error');
      }, 12000);
      return () => {
        cancelled = true;
        window.clearInterval(interval);
        window.clearTimeout(timeout);
        script.removeEventListener('load', onLoad);
        if (widgetIdRef.current !== null && window.turnstile) window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current !== null && window.turnstile) window.turnstile.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    };
  }, [siteKey, onToken]);

  if (status === 'missing') return <div className="captcha-note">CAPTCHA site key is not configured. Add VITE_TURNSTILE_SITE_KEY to your .env file.</div>;
  if (status === 'error') return <div className="captcha-note error">CAPTCHA could not load. Check your internet connection and Turnstile site key, then refresh.</div>;
  return <div className="captcha-wrap"><div ref={elementRef} />{status === 'expired' && <span className="captcha-note">CAPTCHA expired. Complete it again.</span>}</div>;
}
