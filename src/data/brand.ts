// Photos of people who fix their own cars, for the intro, sign-up and empty states.
// Credited in the legal modal.

export type BrandPhoto = { src: string; alt: string; author: string; site: string; page: string; tall: boolean };

export const BRAND_PHOTOS: BrandPhoto[] = [
  { src: '/brand/mech-01.webp', alt: "A young man and woman in dark denim and sunglasses pose in a dim garage, with a red project car beside them.", author: "Alireza heidarpour", site: "Unsplash", page: "https://unsplash.com/photos/two-stylish-people-posing-in-a-dimly-lit-garage-1D4SZOeJbuY", tall: true },
  { src: '/brand/mech-02.webp', alt: "A young Black woman in red coveralls holds a hard hat in front of an open car hood.", author: "King Zubby", site: "Pexels", page: "https://www.pexels.com/photo/woman-mechanic-in-front-of-a-car-14682210/", tall: true },
  { src: '/brand/mech-03.webp', alt: "A young Asian woman in navy work overalls and a white tee leans back on a dark car in a shop.", author: "Henry Suwardi", site: "Pexels", page: "https://www.pexels.com/photo/portrait-of-female-mechanic-leaning-on-car-41003419/", tall: true },
  { src: '/brand/mech-04.webp', alt: "A young woman with curly copper hair crouches behind a spare wheel in front of a red classic car in a garage.", author: "Alireza heidarpour", site: "Unsplash", page: "https://unsplash.com/photos/woman-with-curly-hair-crouching-by-car-tire-in-garage-RURiutAN840", tall: true },
  { src: '/brand/mech-05.webp', alt: "A young Black man works a wrench on a stripped engine block in a dim workshop yard.", author: "dionisio castigotivane", site: "Pexels", page: "https://www.pexels.com/photo/a-young-man-is-working-on-a-car-engine-28153670/", tall: true },
  { src: '/brand/mech-06.webp', alt: "A young man in a cap lies on the garage floor pumping a floor jack under a red hatchback, tools laid out around him.", author: "Joseph Pillado", site: "Unsplash", page: "https://unsplash.com/photos/a-man-working-on-a-car-in-a-garage-n99UTGfbvFQ", tall: false },
  { src: '/brand/mech-07.webp', alt: "Wide shot of a neon-lit shop at night: one mechanic at the workbench, another over a red classic car, a car up on the lift.", author: "cottonbro studio", site: "Pexels", page: "https://www.pexels.com/photo/man-in-black-jacket-sitting-on-black-wooden-chair-4488665/", tall: false },
  { src: '/brand/mech-08.webp', alt: "A young Black man in a leather jacket sits in the driver's seat of a classic convertible and looks at the camera.", author: "MART PRODUCTION", site: "Pexels", page: "https://www.pexels.com/photo/a-man-sitting-in-the-car-8096443/", tall: false },
  { src: '/brand/mech-09.webp', alt: "Close-up of greasy hands with a ring spanner working in a dark engine bay.", author: "Christian Buehner", site: "Unsplash", page: "https://unsplash.com/photos/hands-working-on-car-engine-Fd6osyVbtG4", tall: false },
  { src: '/brand/mech-10.webp', alt: "A tattooed young woman kneels in warm evening light picking a socket from an open toolkit next to a pink motorbike.", author: "Anastasia Shuraeva", site: "Pexels", page: "https://www.pexels.com/photo/man-in-black-tank-top-and-pants-getting-tools-9607015/", tall: false },
];
export const brandPhoto = (n: number) => BRAND_PHOTOS[n - 1];
