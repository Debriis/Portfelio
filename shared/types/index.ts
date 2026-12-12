export interface Media {
  src: string;
  alt: string;
}
export interface GameShowcase {
  boardPosition?: { x: number; y: number; width: number; height: number };
  id: string;
  title: string;
  description: string;
  genre: string;
  engine?: string;
  technologies: string[];
  gameplayVideo?: string;
  poster: Media;
  projectUrl?: string;
  sourceUrl?: string;
  placeholder?: boolean;
  detailsPending?: boolean;
}
export interface Project {
  games?: GameShowcase[];
  detailTheme?: "dark" | "paper" | "mint";
  boardPreview?: Media & {
    width: number;
    height: number;
    shape?: "disc" | "phone" | "image";
    /** Back-left, back-right, then front phone mockups. */
    screens?: Media[];
  };
  id: string;
  channel: number;
  title: string;
  category: string;
  description: string;
  sample: boolean;
  thumbnail: Media;
  images: Media[];
  video?: string;
  technologies: string[];
  liveUrl?: string;
  liveLabel?: string;
  sourceUrl?: string;
  position: { x: number; y: number; rotation: number };
  accent?: string;
}
export interface Profile {
  name: string;
  role: string;
  introduction: string;
  supportingText: string;
  email?: string;
  availability?: string;
  socials: { label: string; url: string }[];
}
export interface Portfolio {
  profile: Profile;
  projects: Project[];
}
export interface ApiError {
  error: { code: string; message: string };
}
