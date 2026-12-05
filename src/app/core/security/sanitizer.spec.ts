import { fileRejection, isSafeEmail, isSafeUrl, isSuspicious, sanitizeText } from './sanitizer';

/** Input hardening — the web twin of the mobile `SecuritySanitizer` contract. */
describe('sanitizer', () => {
  it('strips script shells and event handlers', () => {
    // Tags die; inner text survives as inert text, like the Dart sanitizer.
    expect(sanitizeText('hello <script>alert(1)</script> world')).toBe('hello alert(1) world');
    // Inert img shell stays; only the handler attribute dies.
    expect(sanitizeText('a<img onerror=x>b')).toBe('a<img >b');
    expect(sanitizeText('plain text')).toBe('plain text');
  });

  it('flags suspicious payloads', () => {
    expect(isSuspicious('<script>alert(1)</script>')).toBe(true);
    expect(isSuspicious('javascript:alert(1)')).toBe(true);
    expect(isSuspicious('SELECT * FROM users')).toBe(true);
    expect(isSuspicious('plain words')).toBe(false);
    expect(isSuspicious('Africa/Cairo')).toBe(false);
    expect(isSuspicious('')).toBe(false);
  });

  it('allows only safe link schemes', () => {
    expect(isSafeUrl('https://wa.me/20100')).toBe(true);
    expect(isSafeUrl('mailto:a@b.test')).toBe(true);
    expect(isSafeUrl('tel:+20100')).toBe(true);
    expect(isSafeUrl('/parent/settings')).toBe(true);
    expect(isSafeUrl('#frag')).toBe(true);
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('data:text/html;base64,x')).toBe(false);
    expect(isSafeUrl('')).toBe(false);
  });

  it('rejects header-injection emails', () => {
    expect(isSafeEmail('a@b.test')).toBe(true);
    expect(isSafeEmail('a@b')).toBe(false);
    expect(isSafeEmail('a@b.test')).toBe(true);
    expect(isSafeEmail('<x>@b.test')).toBe(false);
  });

  it('guards file uploads by extension, mime and size', () => {
    const allowed = [
      { ext: 'png', mime: 'image/png' },
      { ext: 'jpg', mime: 'image/jpeg' },
    ];
    expect(fileRejection('a.png', 10, 'image/png', allowed)).toBeNull();
    expect(fileRejection('a.exe', 10, 'application/x-msdownload', allowed)).toBe('bad_type');
    expect(fileRejection('a.png', 10, 'image/jpeg', allowed)).toBe('bad_type');
    expect(fileRejection('a.png', 6 * 1024 * 1024, 'image/png', allowed)).toBe('too_large');
    expect(fileRejection('a.png', 0, 'image/png', allowed)).toBe('empty');
  });
});
