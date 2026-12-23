import { describe, expect, it } from 'vitest';
import { EVERY_NOTIFICATION, ONE_OF_EACH } from '../../../test-support/notification-fixtures';
import { renderEmail } from './email';

const APP_URL = 'https://app.sieve.test';
const ADMITTED = ONE_OF_EACH['reviewer-admitted'];
const TURNED_DOWN = ONE_OF_EACH['reviewer-turned-down'];

describe('renderEmail', () => {
  it('greets an admitted Reviewer by name and links to their dashboard', () => {
    const email = renderEmail(ADMITTED, { appUrl: APP_URL, displayName: 'Ada' });

    expect(email.subject).toBe("You're now a Sieve Reviewer");
    expect(email.link).toBe('https://app.sieve.test/reviewer/dashboard');
    expect(email.html).toContain('Hello Ada,');
    expect(email.html).toContain("you've been admitted as a Sieve Reviewer");
    expect(email.html).toContain('href="https://app.sieve.test/reviewer/dashboard"');
    expect(email.html).toContain('Open your dashboard');
    expect(email.html).toContain('Best regards,<br />The Sieve Team');
  });

  it.each([undefined, '', '   '])('greets a User without a name (%j) with "Hello,"', (name) => {
    const email = renderEmail(ADMITTED, {
      appUrl: APP_URL,
      ...(name !== undefined && { displayName: name }),
    });

    expect(email.html).toContain("<p>Hello, you've been admitted as a Sieve Reviewer.</p>");
  });

  it.each(EVERY_NOTIFICATION)(
    'wraps $kind in the Sieve layout, without reading the clock',
    (notification) => {
      const render = () => renderEmail(notification, { appUrl: APP_URL, displayName: 'Ada' });

      const { html } = render();

      expect(html).toMatch(/^<!DOCTYPE html>/);
      expect(html).toContain('<img src="https://app.sieve.test/header.png" alt="Sieve"');
      expect(html).toContain('<div class="footer"><p>© Sieve Scientific Inc.</p></div>');
      expect(html).not.toMatch(/20\d\d/);
      expect(render()).toEqual(render());
    },
  );

  it.each(EVERY_NOTIFICATION)('signs $kind off from The Sieve Team', (notification) => {
    const { html } = renderEmail(notification, { appUrl: APP_URL });

    expect(html).toMatch(/,<br \/>The Sieve Team<\/p>\s*<\/div>\s*<div class="footer">/);
  });

  it.each(EVERY_NOTIFICATION)(
    'never calls the Reviewer request an application, approval or acceptance in $kind',
    (notification) => {
      const { subject, html } = renderEmail(notification, { appUrl: APP_URL });
      const text = `${subject} ${html}`.toLowerCase();

      expect(text).not.toContain('application');
      expect(text).not.toContain('approve');
      expect(text).not.toContain('accepted');
      expect(text).not.toContain('peer-reviewer');
    },
  );

  it.each(EVERY_NOTIFICATION)('escapes the name in $kind', (notification) => {
    const email = renderEmail(notification, {
      appUrl: APP_URL,
      displayName: '<script>alert(1)</script> "Ada" & <a href="https://evil.test">click</a>',
    });

    expect(email.html).not.toContain('<script>');
    expect(email.html).not.toContain('evil.test">');
    expect(email.html).toContain(
      'Hello &lt;script&gt;alert(1)&lt;/script&gt; &quot;Ada&quot; &amp; &lt;a href=&quot;https://evil.test&quot;&gt;click&lt;/a&gt;,',
    );
  });

  it('tells a turned-down User, with no link', () => {
    const email = renderEmail(TURNED_DOWN, { appUrl: APP_URL, displayName: 'Ada' });

    expect(email.subject).toBe('An update on your request to become a Sieve Reviewer');
    expect(email.link).toBeUndefined();
    expect(email.html).toContain('Hello Ada,');
    expect(email.html).toContain('becoming a Reviewer on the Sieve platform');
    expect(email.html).toContain('unable to admit you as a Reviewer at this time');
    expect(email.html).toContain("You're welcome to try again in the future.");
    expect(email.html).toContain('Sincerely,<br />The Sieve Team');
    expect(email.html).not.toContain('<a ');
  });
});
