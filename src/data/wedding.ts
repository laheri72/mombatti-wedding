/**
 * Single source of truth for all event facts, approved copy, and unresolved TODOs.
 * Components must never hardcode names, dates, times, venue, or sign-off strings.
 */

/** Approved surname matching card Arabic (مومبتّي والا). */
const GROOM_FAMILY_SURNAME = "Mombatti wala" as const;

export type EventId = "e1" | "e2" | "e3";

export interface WeddingEvent {
  readonly id: EventId;
  readonly name: string;
  readonly startsAt: string;
  readonly endsAt: null;
  readonly hijriLabel: string;
  readonly venueId: "main-venue";
  readonly isMainEvent?: boolean;
  readonly ribbon?: string;
}

export const wedding = {
  siteTitle: "Mulla Mohammed weds Fatema",
  monogram: "FM",
  timeZone: "Asia/Kolkata",
  locale: "en-IN",
  familySurname: GROOM_FAMILY_SURNAME,
  familySurnameNeedsConfirmation: false,
  groom: {
    name: "Mulla Mohammed",
    father: `Mufaddal Bhai ${GROOM_FAMILY_SURNAME}`,
  },
  bride: {
    name: "Fatema",
    father: "Shaikh Mustafa Bhai Rampurawala",
  },
  coupleOrnament: "ni shaadi ma'a",
  nikahWording:
    "Nikah no sharaf Aqa Moula (TUS) na dast mubarak par naseeb thayo che",
  familySignoff: `${GROOM_FAMILY_SURNAME} family na salaam`,
  mainDateIso: "2027-01-14T12:30:00+05:30",
  mainHijriDate: "7th Shaban ul Karim 1448 H",
  hostWhatsApp: {
    digits: "916262404662",
    display: "+91 62624 04662",
  },
  venue: {
    id: "main-venue",
    name: "Mazaar e Najmi",
    city: "Ujjain",
    /** Hidden until street/entrance text is separately requested */
    address: null as string | null,
    entranceNote: null as string | null,
    coordinates: null as { readonly lat: number; readonly lng: number } | null,
    mapsUrl: "https://maps.app.goo.gl/CxNrWsPTGk9KTQDe9",
    mapsEmbedUrl:
      "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3667.450701755134!2d75.77125199999999!3d23.190240000000003!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x396375004dbb1f3b%3A0xb547972340950b69!2sMazar%20E%20Najmi%20-%20Syedna%20Abdul%20Qadir%20Najmuddin%20Saheb%20RA!5e0!3m2!1sen!2sin!4v1795890069175!5m2!1sen!2sin",
    mapsSearchUrl:
      "https://www.google.com/maps/search/?api=1&query=Mazaar%20e%20Najmi%2C%20Ujjain",
  },
  events: [
    {
      id: "e1",
      name: "Katha & Mama Mosala",
      startsAt: "2027-01-13T10:00:00+05:30",
      endsAt: null,
      hijriLabel: "6th Shaban ul karim",
      venueId: "main-venue",
    },
    {
      id: "e2",
      name: "Darees & Pannat",
      startsAt: "2027-01-13T19:30:00+05:30",
      endsAt: null,
      hijriLabel: "6th Shaban ul karim",
      venueId: "main-venue",
    },
    {
      id: "e3",
      name: "Darees & Walima",
      startsAt: "2027-01-14T12:30:00+05:30",
      endsAt: null,
      hijriLabel: "7th Shaban ul karim 1448 H",
      venueId: "main-venue",
      isMainEvent: true,
      ribbon: "Shaadi",
    },
  ] as readonly WeddingEvent[],
  mainEventId: "e3" as EventId,
  day1StartAt: "2027-01-13T00:00:00+05:30",
  day2StartAt: "2027-01-14T00:00:00+05:30",
  afterEventModeAt: "2027-01-15T00:00:00+05:30",
  defaults: {
    inviteOnly: false,
    publicCounters: true,
    wishesWallEnabled: true,
    rsvpDeadline: null as string | null,
    retentionDaysAfterWedding: 30,
    googleCalendarFallbackDurationMinutes: 60,
  },
  optionalGuestInfo: {
    dressCode: null as string | null,
    parking: null as string | null,
    stay: null as string | null,
    travel: null as string | null,
  },
  groomMessage: [
    "Assalamo Alaikum Ya Habibi! ❤️",
    "Alhamdolillah, Aakhir Kaar Mara Shadi No Waqat Awi Gayo Che!",
    "Aapne Tahe Dil Ni Khushi Na Sath, Ane Ma'al ikram Dawat Pesh Karu chu Ke Mara Shadi Na Mubarak Moke Par Zaroor Tashreef Laujo.",
    "Aapni Mojudgi Mara Masarrat Ne Aur Bhi Wadhawi Dese.",
    "Dawat Namo Moklo Che.",
    "Aapne Awanuj Che, Koi Bahano Nai Chale!😂",
    "Inshallah An-qareeb Mulaqaat thase! 🥳",
  ] as readonly string[],
  copy: {
    envelopeCaption: "Dawat Namo Moklo Che",
    envelopeHint: "Tap to open",
    skipIntro: "Skip",
    heroTitle: "Mulla Mohammed weds Fatema",
    programmeTitle: "Programme · Inshallah",
    mainCta: "View Programme",
    rsvpCta: "Aapne Awanuj Che — RSVP karo",
    rsvpHeading: "Will you join us?",
    rsvpYes: "Yes, Inshallah",
    rsvpMaybe: "Maybe",
    rsvpNo: "Can't make it",
    rsvpNoHelper: "We'll miss you. Your duas mean a lot.",
    rsvpSubmit: "Send my reply",
    rsvpSuccess: "Shukran! Your reply has been received.",
    rsvpClosed: "RSVPs are currently closed. Please contact the family.",
    rsvpOffline: "We couldn't confirm your reply. Please retry or use WhatsApp.",
    afterEvent: "Alhamdulillah — thank you for your duas.",
    shareTitle: "Mulla Mohammed weds Fatema",
    boardRefreshNote: "Updates periodically",
    wishesEmpty: "Be the first to send your wishes",
  },
} as const;
