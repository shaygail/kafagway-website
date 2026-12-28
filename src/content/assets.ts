/**
 * Replace a photograph by swapping the file at `src` and setting `placeholder` to false.
 * Components read this manifest only — they do not hard-code image paths.
 * The homepage video is the clinic's own. The photographs are generated placeholders.
 */
export type Asset = {
  src: string;
  alt: string;
  width: number;
  height: number;
  placeholder: boolean;
  /** Uploaded file is a video. Photographs leave this unset. */
  video?: boolean;
  /** A tighter crop of the video for phones. */
  phoneSrc?: string;
  /** The video's first frame, shown while it loads. */
  poster?: string;
};

export const assets = {
  heroDental: {
    src: "/videos/clinic-reception.mp4",
    phoneSrc: "/videos/clinic-reception-phone.mp4",
    poster: "/images/clinic-reception.webp",
    alt: "A slow look across the clinic reception, ending on the Kafagway Dental Center sign.",
    width: 1280,
    height: 720,
    placeholder: false,
    video: true,
  },
  clinicInterior: {
    src: "/images/clinic-interior.webp",
    alt: "Placeholder for the clinic interior. A photograph of the practice has not been supplied.",
    width: 1600,
    height: 1200,
    placeholder: true,
  },
  clinicTeam: {
    src: "/images/clinic-team.webp",
    alt: "Placeholder for the clinic team. Portraits have not been supplied.",
    width: 1400,
    height: 1600,
    placeholder: true,
  },
  aboutClinic: {
    src: "/images/about-clinic.webp",
    alt: "Placeholder for the about page. A photograph of the clinic has not been supplied.",
    width: 1600,
    height: 1200,
    placeholder: true,
  },
  serviceGeneral: {
    src: "/images/service-general.webp",
    alt: "Placeholder photograph for a general treatment section. Not a clinical image.",
    width: 1600,
    height: 1200,
    placeholder: true,
  },
  serviceRestorative: {
    src: "/images/service-restorative.webp",
    alt: "Placeholder photograph for restorative treatment. Not a clinical image.",
    width: 1600,
    height: 1200,
    placeholder: true,
  },
  /**
   * Filename kept from the redesign brief. Implant treatment is not published on the
   * current website, so this frame is used as a neutral placeholder beside root canal care.
   */
  serviceImplant: {
    src: "/images/service-implant.webp",
    alt: "Placeholder photograph beside root canal treatment. A clinic image has not been supplied.",
    width: 1600,
    height: 1200,
    placeholder: true,
  },
  serviceCosmetic: {
    src: "/images/service-cosmetic.webp",
    alt: "Placeholder photograph for cosmetic treatment. Not a before-and-after image.",
    width: 1600,
    height: 1200,
    placeholder: true,
  },
  closingVisit: {
    src: "/images/hero-dental.webp",
    alt: "Placeholder for the appointments film. A clinic video has not been supplied.",
    width: 1400,
    height: 1800,
    placeholder: true,
  },
  patientExperience: {
    src: "/images/patient-experience.webp",
    alt: "Placeholder photograph beside the patient journey. Not a picture of a patient.",
    width: 1600,
    height: 1200,
    placeholder: true,
  },
  /**
   * Circular emblem from the clinic’s supplied logo. The wordmark in that file is black
   * on a black field, so the name is set in type beside this mark. Do not CSS-invert it.
   */
  logo: {
    src: "/images/kafagway-logo.png",
    alt: "",
    width: 698,
    height: 699,
    placeholder: false,
  },
} as const satisfies Record<string, Asset>;

export type AssetKey = keyof typeof assets;
