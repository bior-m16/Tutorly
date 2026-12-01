// Tutorly's privacy policy and terms of use, shown in the app (Help → Privacy policy / Terms of use).
// DRAFT: written to match what the app actually does today. Have it reviewed before launch, and update
// it whenever a new service or kind of data is added.

export const LEGAL_UPDATED = 'December 1, 2026';

export interface LegalSection {
  heading: string;
  body: string[];
}

export function privacyPolicy(contact: string): LegalSection[] {
  return [
    {
      heading: 'Who we are',
      body: [
        'Tutorly is a study app that explains homework step by step, makes quizzes, flashcards and summaries, helps with writing, and offers a live voice tutor called Tia. This policy explains what we collect, why, and the choices you have.',
      ],
    },
    {
      heading: 'What we collect',
      body: [
        'Account details: if you create an account, your name and email address, or the name and email shared by Google or Apple when you sign in with them. You can use Tutorly without an account; we then give your device an anonymous ID.',
        'What you send us: the photos, typed questions, notes and messages you send to get help, and your voice during live calls with Tia.',
        'Your study data: your history, flashcard decks, summaries, writing and tutor chats. These are stored on your device, and also in your account if you are signed in.',
        'Usage and purchases: how many free uses you have had today, and whether you have Tutorly Plus. Payments are handled by Apple or Google; we never see your card details.',
        'We do not collect your contacts or precise location, and we do not sell your personal information or use it to show you ads.',
      ],
    },
    {
      heading: 'How we use it',
      body: [
        'To answer your questions and run the study tools and live tutor.',
        'To keep your study data in sync across your devices when you are signed in.',
        'To apply the free daily limit and give Plus members unlimited use.',
        'To keep the service secure and to fix problems.',
      ],
    },
    {
      heading: 'Services that help us run Tutorly',
      body: [
        'Supabase stores accounts and study data and runs our servers.',
        'Anthropic (Claude) processes your questions, photos and messages to write answers.',
        'ElevenLabs runs live voice calls with Tia, including turning speech into text and text into speech.',
        'Cloudflare may route requests to the AI service.',
        'RevenueCat, Apple and Google handle subscriptions and payments.',
        'Each of these providers processes data only to provide its service to us.',
      ],
    },
    {
      heading: 'How long we keep it',
      body: [
        'Study data in your account is kept until you delete it or delete your account. Usage counts are kept only as long as needed to apply limits. Data on your device stays until you delete it or remove the app.',
      ],
    },
    {
      heading: 'Your choices',
      body: [
        'Delete single items from History and your other lists at any time.',
        'Clear everything on a device in Help → Clear my data on this device.',
        'Delete your account in Profile → Account → Delete account. This permanently removes your account and the study data saved to it.',
        'Depending on where you live, you may have rights to access, correct, export or delete your data. Contact us to use them.',
      ],
    },
    {
      heading: 'Children',
      body: [
        'Tutorly is meant for students aged 13 and over. We do not knowingly collect personal information from children under 13. If you believe a child under 13 has given us personal information, contact us and we will delete it.',
      ],
    },
    {
      heading: 'Security',
      body: [
        'Data is sent over encrypted connections, and each account can only reach its own study data. No system is perfectly secure, so please use a password you do not use elsewhere.',
      ],
    },
    {
      heading: 'Changes and contact',
      body: [
        'If we change this policy we will update the date above and, for important changes, tell you in the app.',
        `Questions or requests: ${contact}.`,
      ],
    },
  ];
}

export function termsOfUse(contact: string): LegalSection[] {
  return [
    {
      heading: 'Using Tutorly',
      body: [
        'By using Tutorly you agree to these terms. If you are under 18, please make sure a parent or guardian is happy for you to use it. Tutorly is for students aged 13 and over.',
      ],
    },
    {
      heading: 'Learning, not cheating',
      body: [
        'Tutorly shows steps so you can understand your work. You are responsible for how you use it, including following your school or teacher rules about outside help.',
      ],
    },
    {
      heading: 'AI answers can be wrong',
      body: [
        'Answers, explanations, summaries and the live tutor are produced by AI and can contain mistakes. Check important work, and do not rely on Tutorly for medical, legal, financial or safety advice.',
      ],
    },
    {
      heading: 'Your account',
      body: [
        'Keep your login details safe and give accurate information when you sign up. You can delete your account at any time in Profile → Account.',
      ],
    },
    {
      heading: 'Acceptable use',
      body: [
        "Don't use Tutorly to break the law, harass anyone, upload content you have no right to share, or try to break, overload or get around the app's limits or security. We may suspend accounts that do.",
      ],
    },
    {
      heading: 'Your content',
      body: [
        'You keep ownership of what you send to Tutorly. You let us process it to provide the service, as described in the privacy policy. You may use the answers and study materials Tutorly makes for you for your own learning.',
      ],
    },
    {
      heading: 'Free plan and Tutorly Plus',
      body: [
        'The free plan includes a set number of uses each day. Tutorly Plus is an auto-renewing subscription bought through the App Store or Google Play. It renews at the price shown unless you cancel at least 24 hours before the period ends, and you manage or cancel it in your store account settings. Refunds follow Apple or Google rules.',
        'We may change features, limits or prices. Price changes for Plus follow the store rules, which include notice to you.',
      ],
    },
    {
      heading: 'Availability and liability',
      body: [
        'We work to keep Tutorly running but cannot promise it will always be available or error-free. To the extent the law allows, Tutorly is provided "as is", and we are not liable for indirect losses or for decisions made based on its answers.',
      ],
    },
    {
      heading: 'Changes and contact',
      body: [
        'We may update these terms. If the changes are important we will tell you in the app, and continuing to use Tutorly means you accept them.',
        `Questions: ${contact}.`,
      ],
    },
  ];
}
