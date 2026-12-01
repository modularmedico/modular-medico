/**
 * Medical colleges (MBBS) in Pakistan, for the sign-up drop-down. Grouped by province/region for
 * the picker headings; the picker also has an "Other" option so a missing or newly-opened college
 * never blocks a student. Please verify against the current PMDC recognised-college list and
 * add/remove entries here as it changes.
 */
export interface CollegeGroup {
  region: string;
  colleges: string[];
}

export const PAKISTAN_COLLEGE_GROUPS: CollegeGroup[] = [
  {
    region: "Punjab",
    colleges: [
      "Akhtar Saeed Medical & Dental College, Lahore",
      "Al-Aleem Medical College, Lahore",
      "Allama Iqbal Medical College, Lahore",
      "Ameer-ud-Din Medical College, Lahore",
      "Amna Inayat Medical College, Lahore",
      "Avicenna Medical College, Lahore",
      "Azra Naheed Medical College, Lahore",
      "CMH Lahore Medical College",
      "Central Park Medical College, Lahore",
      "Continental Medical College, Lahore",
      "D.G. Khan Medical College",
      "Faisalabad Medical University",
      "Fatima Jinnah Medical University, Lahore",
      "Fatima Memorial College of Medicine & Dentistry, Lahore",
      "Gujranwala Medical College",
      "Independent Medical College, Faisalabad",
      "Islam Medical College, Sialkot",
      "King Edward Medical University, Lahore",
      "Khawaja Muhammad Safdar Medical College, Sialkot",
      "Lahore Medical & Dental College",
      "Multan Medical & Dental College",
      "Nawaz Sharif Medical College, Gujrat",
      "Nishtar Medical University, Multan",
      "Quaid-e-Azam Medical College, Bahawalpur",
      "Rashid Latif Medical College, Lahore",
      "Rawalpindi Medical University",
      "Sahiwal Medical College",
      "Sargodha Medical College",
      "Services Institute of Medical Sciences, Lahore",
      "Shalamar Medical & Dental College, Lahore",
      "Sharif Medical & Dental College, Lahore",
      "Sheikh Zayed Medical College, Rahim Yar Khan",
      "University College of Medicine & Dentistry, Lahore",
      "University Medical & Dental College, Faisalabad",
      "Women Medical College, Sialkot",
    ],
  },
  {
    region: "Islamabad / Rawalpindi",
    colleges: [
      "Army Medical College, Rawalpindi",
      "Foundation University Medical College, Islamabad",
      "Fazaia Medical College, Islamabad",
      "Federal Medical & Dental College, Islamabad",
      "HITEC Institute of Medical Sciences, Taxila",
      "Islamabad Medical & Dental College",
      "Rawal Institute of Health Sciences, Islamabad",
      "Shifa College of Medicine, Islamabad",
      "Wah Medical College",
      "Watim Medical & Dental College, Rawalpindi",
      "Yusra Medical & Dental College, Islamabad",
    ],
  },
  {
    region: "Sindh",
    colleges: [
      "Aga Khan University Medical College, Karachi",
      "Al-Tibri Medical College, Karachi",
      "Baqai Medical College, Karachi",
      "Bahria University Medical & Dental College, Karachi",
      "Chandka Medical College, Larkana",
      "Dow International Medical College, Karachi",
      "Dow Medical College, Karachi",
      "Ghulam Muhammad Mahar Medical College, Sukkur",
      "Hamdard College of Medicine & Dentistry, Karachi",
      "Indus Medical College, Tando Muhammad Khan",
      "Isra University, Hyderabad",
      "Jinnah Medical & Dental College, Karachi",
      "Karachi Institute of Medical Sciences (CMH Malir)",
      "Karachi Medical & Dental College",
      "Khairpur Medical College",
      "Liaquat National Medical College, Karachi",
      "Liaquat University of Medical & Health Sciences, Jamshoro",
      "Muhammad Medical College, Mirpurkhas",
      "Peoples University of Medical & Health Sciences for Women, Nawabshah",
      "Shaheed Mohtarma Benazir Bhutto Medical College, Lyari, Karachi",
      "Sindh Medical College, Karachi",
      "Ziauddin Medical College, Karachi",
    ],
  },
  {
    region: "Khyber Pakhtunkhwa",
    colleges: [
      "Abbottabad International Medical College",
      "Ayub Medical College, Abbottabad",
      "Bacha Khan Medical College, Mardan",
      "Bannu Medical College",
      "Frontier Medical College, Abbottabad",
      "Gajju Khan Medical College, Swabi",
      "Gomal Medical College, D.I. Khan",
      "Kabir Medical College, Peshawar",
      "Khyber Girls Medical College, Peshawar",
      "Khyber Medical College, Peshawar",
      "Kohat Institute of Medical Sciences",
      "Nowshera Medical College",
      "Northwest School of Medicine, Peshawar",
      "Pak International Medical College, Peshawar",
      "Peshawar Medical College",
      "Rehman Medical College, Peshawar",
      "Saidu Medical College, Swat",
      "Women Medical College, Abbottabad",
    ],
  },
  {
    region: "Balochistan",
    colleges: [
      "Bolan Medical College, Quetta",
      "Jhalawan Medical College, Khuzdar",
      "Loralai Medical College",
      "Makran Medical College, Turbat",
    ],
  },
  {
    region: "Azad Kashmir / Gilgit-Baltistan",
    colleges: [
      "Azad Jammu & Kashmir Medical College, Muzaffarabad",
      "Mohi-ud-Din Islamic Medical College, Mirpur",
      "Poonch Medical College, Rawalakot",
    ],
  },
];

export const ALL_PAKISTAN_COLLEGES: string[] = PAKISTAN_COLLEGE_GROUPS.flatMap((g) => g.colleges).sort((a, b) => a.localeCompare(b));

/** Sentinel for "my college isn't listed" - the picker then asks for the name. */
export const OTHER_COLLEGE = "Other (not listed)";

export const MBBS_YEARS: { id: string; label: string }[] = [
  { id: "1", label: "1st Year MBBS" },
  { id: "2", label: "2nd Year MBBS" },
  { id: "3", label: "3rd Year MBBS" },
  { id: "4", label: "4th Year MBBS" },
  { id: "5", label: "Final Year MBBS" },
  { id: "graduate", label: "Graduated / House Officer" },
];

export const mbbsYearLabel = (id?: string | null) => MBBS_YEARS.find((y) => y.id === id)?.label ?? "";
