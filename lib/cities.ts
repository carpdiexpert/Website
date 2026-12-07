
export const CITIES = {
  pune: {
    name: "Pune",
    state: "Maharashtra",

    newCars: {
      standardCars: 1999,
      luxuryCars: 3499, // Placeholder
      evCars: 2499, // Placeholder
    },

    usedCar: 2799,
  },

  mumbai: {
    name: "Mumbai",
    state: "Maharashtra",

    newCars: {
      standardCars: 2699,
      luxuryCars: 3699, // Placeholder
      evCars: 2999, // Placeholder
    },

    usedCar: 3299,
  },
  nagpur: {
    name: "Nagpur",
    state: "Maharashtra",

    newCars: {
      standardCars: 1999,
      luxuryCars: 3499, // Placeholder
      evCars: 2499, // Placeholder
    },

    usedCar: 2799,
  },
  nashik: {
    name: "Nashik",
    state: "Maharashtra",

    newCars: {
      standardCars: 1999,
      luxuryCars: 3499, // Placeholder
      evCars: 2499, // Placeholder
    },

    usedCar: 2799,
  },

  vadodara: {
    name: "Vadodara",
    state: "Gujarat",

    newCars: {
      standardCars: 1999,
      luxuryCars: 3499, // Placeholder
      evCars: 2499, // Placeholder
    },

    usedCar: 2799,
  },

  ahmedabad: {
    name: "Ahmedabad",
    state: "Gujarat",

    newCars: {
      standardCars: 1999,
      luxuryCars: 3499, // Placeholder
      evCars: 2499, // Placeholder
    },

    usedCar: 2799,
  },

} as const;

export type CitySlug = keyof typeof CITIES;

export type CityConfig = (typeof CITIES)[CitySlug];

export function getCity(slug: string) {
  return CITIES[slug.toLowerCase() as CitySlug] ?? null;
}
