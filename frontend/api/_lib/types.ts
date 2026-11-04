export interface Track {
  id: number;
  title: string;
  slug: string;
  meta: string;
  art_url: string;
  link_url: string;
  order: number;
  description?: string;
  year?: number | null;
  youtube_url?: string;
  apple_music_url?: string;
  spotify_url?: string;
  is_published: boolean;
  /** Archived tracks are hidden everywhere on the public site but kept in the admin. */
  is_archived?: boolean;
  is_highlighted: boolean;
  is_unreleased: boolean;
  release_at?: string | null;
  presave_url?: string;
  /** Optional #rrggbb accent for the unreleased page; empty = the site default. */
  accent_color?: string;
  release_email_sent?: boolean;
  /** ISO datetime after which is_highlighted should be ignored (auto-expires). */
  highlighted_until?: string | null;
  /** ISO datetime when a draft track should auto-publish. */
  publish_at?: string | null;
}

export interface FeaturedVideo {
  id: number;
  title: string;
  youtube_id: string;
  order: number;
}

export interface GalleryImage {
  id: number;
  image: string;
  image_url: string;
  caption: string;
  order: number;
  created_at: string;
}

export interface ReleaseCountdown {
  id: 1;
  enabled: boolean;
  song_title: string;
  release_at: string | null;
  presave_url: string;
  header_image_url: string;
  header_image_crop: "center" | "top" | "bottom" | "left" | "right";
  header_image_file_url: string;
  header_image_focus_x: number;
  header_image_focus_y: number;
  header_video_url: string;
  header_video_file_url: string;
  header_video_focus_mobile_x?: number;
  header_video_focus_mobile_y?: number;
}

export interface Subscriber {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  subscribed_at: string;
}

export interface PendingSubscriber {
  token: string;
  first_name: string;
  last_name: string;
  email: string;
  created_at: string;
}

export const DEFAULT_COUNTDOWN: ReleaseCountdown = {
  id: 1,
  enabled: false,
  song_title: "",
  release_at: null,
  presave_url: "",
  header_image_url: "",
  header_image_crop: "center",
  header_image_file_url: "",
  header_image_focus_x: 50,
  header_image_focus_y: 50,
  header_video_url: "",
  header_video_file_url: "",
  header_video_focus_mobile_x: 50,
  header_video_focus_mobile_y: 50,
};

export interface LiveShow {
  id: number;
  /** ISO datetime the show starts. */
  starts_at: string;
  /** Optional show title, e.g. "Album release party". Shown above the venue. */
  title?: string;
  venue: string;
  city: string;
  ticket_url: string;
  note: string;
  is_sold_out: boolean;
  /** Optional flyer/poster image URL, used as the show's background on the home page. */
  flyer_url?: string;
  created_at: string;
}

export interface AboutContent {
  id: 1;
  heading: string;
  /** Optional bio; blank lines separate paragraphs. */
  body: string;
  booking_email: string;
  /** Absolute URL of the uploaded portrait, or "" to use the site default. */
  portrait_url: string;
  updated_at: string;
}

export const DEFAULT_ABOUT: AboutContent = {
  id: 1,
  heading: "free like a hummingbird",
  body: "",
  booking_email: "beingsaintted@gmail.com",
  portrait_url: "",
  updated_at: "",
};
