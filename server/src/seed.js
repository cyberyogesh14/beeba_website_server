import { COLLECTIONS } from "./collections.js";

export const defaultSettings = {
  name: "Beeba Boys",
  fullName: "Beeba Boys Hair Studio",
  tagline: "Precision Grooming, Refined Style",
  phone: "0492943159",
  email: "beebahairstudio@gmail.com",
  address: "74C Walters Rd, Blacktown NSW 2145",
  hours: "Open 7 Days",
  hoursDetail: "9:00 AM — 8:00 PM",
  whatsapp: "https://wa.me/61492943159",
  instagram: "https://www.instagram.com/beebaboys_hairstudio",
  mapsUrl:
    "https://www.google.com/maps?geocode=Kbn4cDRhoxJrMQqhYaB7K66I&daddr=12/27+Railway+Pde,+Westmead+NSW+2145,+Australia",
  about:
    "Precision grooming, refined style. A premium barbering experience in Blacktown, built around consultation, craft and genuine hospitality.",
};

export const defaultServices = [
  ["mens", "Normal Haircut", "Consultation, precision cut & finish", "$25", "30 min"],
  ["mens", "Zero Fade", "Sharp blended transition", "$30", "35 min"],
  ["mens", "Skin Fade", "Bare-skin seamless gradient", "$40", "45 min"],
  ["mens", "Normal Beard", "Line-up, shape & tidy", "$25", "20 min"],
  ["mens", "Faded Beard", "Full fade blend with design", "$30", "30 min"],
  ["mens", "Clean Shave", "Hot towel ritual shave", "$23", "30 min"],
  ["mens", "Kids Haircut", "Patient & friendly, 12 & under", "$20", "25 min"],
  ["mens", "Mundan", "Clean traditional shave", "$51", "45 min"],
  ["colour", "Hair Colour", "Full coverage, natural finish", "From $45", "60 min"],
  ["colour", "Beard Colour", "Hides grey, matches hair", "From $30", "30 min"],
  ["colour", "Fashion Hair Colour", "Bold, customised statement colour", "From $80", "120 min"],
  ["colour", "Head Foils", "Balayage, money piece & highlights", "$10", "90 min"],
  ["colour", "Hot Oil Massage", "Deep scalp therapy massage", "From $35", "30 min"],
  ["colour", "Hair Spa", "Restore, nourish & shine", "From $55", "45 min"],
  ["colour", "Keratin Treatment", "Frizz control & gloss", "From $120", "150 min"],
  ["colour", "Permanent Straightening", "Silky, salon-grade straight", "From $190", "180 min"],
  ["colour", "Nanoplastia Treatment", "Bond-repair smoothening", "From $120", "150 min"],
  ["colour", "Hair Perming", "Textured curl & volume", "From $140", "150 min"],
  ["colour", "Dandruff Treatment", "Scalp cleanse & relief", "From $50", "40 min"],
  ["facial", "Mini Facial", "Express cleanse & glow", "$45", "30 min"],
  ["facial", "Bleach (Face & Neck)", "Gentle brightening", "$40", "30 min"],
  ["facial", "Skin Brightening", "Even tone & radiance", "$70", "45 min"],
  ["facial", "Collagen Booster", "Firming & plumping", "$80", "50 min"],
  ["facial", "Anti Ageing", "Lifting & line care", "$90", "60 min"],
  ["facial", "Deep Cleansing", "Pore & oil reset", "$85", "60 min"],
  ["facial", "O3+ Treatment", "Oxygen detox facial", "$110", "60 min"],
  ["facial", "Fruit Booster", "Vitamin-rich glow", "$65", "45 min"],
  ["facial", "HydraFacial", "Deep cleanse, extract, hydrate", "$150", "75 min"],
  ["facial", "LED Light Facial", "Collagen light therapy", "$130", "60 min"],
  ["facial", "Full Body Scrub", "Full exfoliation ritual", "$150", "60 min"],
  ["facial", "Full Body Bleach", "Body brightness", "$135", "60 min"],
];

export const defaultBarbers = [
  ["Ramesh", "Master Barber & Founder", "Skin Fades"],
  ["Vijay", "Senior Barber", "Beard Sculpting"],
  ["Suresh", "Colour Specialist", "Balayage & Greys"],
  ["Praveen", "Grooming Therapist", "Facials & Spa"],
];

export const defaultGallery = [
  ["Signature Skin Fade", "Haircut", "/site-assets/gallery1.jpg"],
  ["Beard Sculpt & Line-Up", "Beard", "/site-assets/gallery2.jpg"],
  ["Mid Fade + Taper", "Haircut", "/site-assets/gallery3.jpg"],
  ["Precision Cut Finish", "Haircut", "/site-assets/gallery4.jpg"],
  ["Textured Crop", "Style", "/site-assets/gallery5.jpg"],
  ["Full Fade Transformation", "Haircut", "/site-assets/gallery6.jpg"],
  ["The Beeba Boys Chair", "Studio", "/site-assets/A.jpg"],
  ["Hot Towel Ritual", "Grooming", "/site-assets/B.jpg"],
  ["Colour & Treatment", "Colour", "/site-assets/service1.jpg"],
  ["Sculpted Beard Detail", "Beard", "/site-assets/service2.jpg"],
];

export const defaultTestimonials = [
  [
    "Arjun Mehta",
    "Regular since 2021",
    5,
    "Hands down the cleanest fade in Blacktown. Ramesh maps the blend perfectly every single time and the hot towel finish is next level. I drive 20 minutes and it's worth it.",
  ],
  [
    "Daniel Rowe",
    "Skin Fade Client",
    5,
    "I've tried half a dozen studios in Sydney and none come close to the consistency here. Booking takes seconds, the chair is spotless, and the result is always sharp.",
  ],
  [
    "Ravi Shah",
    "Colour & Keratin",
    5,
    "Suresh blended my greys perfectly — nobody can tell. The keratin treatment was the best money I've spent on my hair in a decade.",
  ],
  [
    "Michael T.",
    "Facial Regular",
    5,
    "The HydraFacial is unreal. My skin genuinely looks better and I look forward to the monthly clean-up. Genuinely a premium experience at an unbeatable price.",
  ],
  [
    "Tom Nguyen",
    "Beard Sculpt",
    5,
    "Vijay took my beard from messy to sculpted in one visit. The shape suits my face perfectly and the fade is seamless. Zero complaints.",
  ],
  [
    "Sandeep K.",
    "Father of two",
    5,
    "Booking the kids here was a great call — they're patient with my son and he's not scared of the chair anymore. Brilliant with adults too.",
  ],
];

const isEmpty = async (db, name) =>
  (await db.collection(name).countDocuments({}, { limit: 1 })) === 0;

export async function seedDatabase(db) {
  if (await isEmpty(db, COLLECTIONS.settings)) {
    await db.collection(COLLECTIONS.settings).insertMany(
      Object.entries(defaultSettings).map(([key, value]) => ({ key, value })),
    );
  }

  if (await isEmpty(db, COLLECTIONS.services)) {
    await db.collection(COLLECTIONS.services).insertMany(
      defaultServices.map(
        ([category, name, detail, price, duration], index) => ({
          category,
          name,
          detail,
          price,
          duration,
          sort_order: index,
          active: 1,
        }),
      ),
    );
  }

  if (await isEmpty(db, COLLECTIONS.barbers)) {
    await db.collection(COLLECTIONS.barbers).insertMany(
      defaultBarbers.map(([name, role, specialty], index) => ({
        name,
        role,
        specialty,
        sort_order: index,
        active: 1,
      })),
    );
  }

  if (await isEmpty(db, COLLECTIONS.gallery)) {
    await db.collection(COLLECTIONS.gallery).insertMany(
      defaultGallery.map(([title, tag, image_url], index) => ({
        title,
        tag,
        image_url,
        sort_order: index,
        active: 1,
      })),
    );
  }

  if (await isEmpty(db, COLLECTIONS.testimonials)) {
    const createdAt = new Date();

    await db.collection(COLLECTIONS.testimonials).insertMany(
      defaultTestimonials.map(([name, role, rating, text], index) => ({
        name,
        role,
        rating,
        text,
        approved: 1,
        sort_order: index,
        created_at: createdAt,
      })),
    );
  }
}
