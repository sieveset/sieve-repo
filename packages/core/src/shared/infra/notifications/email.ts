import type { Notification } from './catalogue';
import { html, type Html } from './html';

export interface RenderOptions {
  /** The app's absolute base URL, without a trailing slash. */
  readonly appUrl: string;
  /** The recipient's name, if they have one. */
  readonly displayName?: string;
}

export interface RenderedEmail {
  readonly subject: string;
  readonly html: string;
  /** The email's call to action, if it has one. */
  readonly link?: string;
}

interface EmailContent {
  readonly subject: string;
  /** Continues the greeting's sentence: "Hello Ada, <intro>". */
  readonly intro?: string;
  readonly paragraphs: readonly string[];
  readonly button?: { readonly label: string; readonly path: string };
  /** The sign-off before "The Sieve Team" (default "Best regards"). */
  readonly closing?: string;
}

/** A Notification's email, in Sieve's layout. */
export function renderEmail(notification: Notification, options: RenderOptions): RenderedEmail {
  const content = contentOf(notification);
  const link = content.button && `${options.appUrl}${content.button.path}`;
  const intro = content.intro === undefined ? '' : ` ${content.intro}`;
  const body = html`<p>${greeting(options.displayName)}${intro}</p>
    ${content.paragraphs.map(
      (text) => html`<p>${text}</p>`,
    )}${content.button && html`<p><a href="${link}" class="button">${content.button.label}</a></p>`}
    <p>${content.closing ?? 'Best regards'},<br />The Sieve Team</p>`;
  return {
    subject: content.subject,
    ...(link !== undefined && { link }),
    html: layout(options.appUrl, body).markup,
  };
}

/** Sieve's email layout. The footer has no year: rendering never reads the clock. */
function layout(appUrl: string, body: Html): Html {
  return html`<!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 0;
            background-color: #f5f7fa;
          }
          .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #ffffff;
            padding: 20px;
          }
          .header {
            text-align: center;
            padding-bottom: 20px;
            border-bottom: 1px solid #dddddd;
          }
          .content {
            padding: 20px 0;
            color: #333333;
            line-height: 1.6;
          }
          .footer {
            text-align: center;
            font-size: 12px;
            color: #888888;
            padding-top: 20px;
            border-top: 1px solid #dddddd;
          }
          .button {
            display: inline-block;
            padding: 12px 24px;
            background-color: #00c4b3;
            color: #ffffff;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <img src="${appUrl}/header.png" alt="Sieve" style="max-width: 150px;" />
          </div>
          <div class="content">${body}</div>
          <div class="footer"><p>© Sieve Scientific Inc.</p></div>
        </div>
      </body>
    </html> `;
}

/** "Hello Ada," or, without a name, "Hello,". */
function greeting(displayName: string | undefined): string {
  const name = displayName?.trim() ?? '';
  return name === '' ? 'Hello,' : `Hello ${name},`;
}

function contentOf(notification: Notification): EmailContent {
  switch (notification.kind) {
    case 'reviewer-admitted':
      return {
        subject: "You're now a Sieve Reviewer",
        intro: "you've been admitted as a Sieve Reviewer.",
        paragraphs: [
          "Sieve invites Reviewers to panels that match their qualifications, and we'll email you when you're invited. Until then there's nothing you need to do.",
        ],
        button: { label: 'Open your dashboard', path: '/reviewer/dashboard' },
      };
    case 'reviewer-turned-down':
      return {
        subject: 'An update on your request to become a Sieve Reviewer',
        paragraphs: [
          'Thank you for your interest in becoming a Reviewer on the Sieve platform.',
          'After careful consideration, we regret to inform you that we are unable to admit you as a Reviewer at this time. Our selection process is highly competitive as we strive to maintain a community of Reviewers with specific and varied experience.',
          "We appreciate the time you took and encourage you to continue building your skills and professional experience. You're welcome to try again in the future.",
          'We wish you the best in your professional endeavors.',
        ],
        closing: 'Sincerely',
      };
  }
}
