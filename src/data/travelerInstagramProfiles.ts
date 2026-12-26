// Use lowercase displayed names as keys; add each public Instagram profile URL in the empty values.
const PROFILES_BY_TRAVELER: Record<string, string> = {
  ayush: 'https://www.instagram.com/ravingrevolution1212/',
  'ishan & rahul': 'https://www.instagram.com/itssrahulg/',
  'ishpreet singh': 'https://www.instagram.com/ishpreet9136/',
  'ria vamsi': '',
  'sushil mathew': 'https://www.instagram.com/thelonewolf_india/',
  'vaibhav rastogi': 'https://www.instagram.com/vaibhavrastogiii/',
  vamsi: '',
  'dr. ankit yadav': 'https://www.instagram.com/drankityadav/',
  'vumi bahl': 'https://www.instagram.com/vuminbahl/',
  'diane edhume': '',
  'arpita patel': '',
  'nikhil chinappa': '',
  'samrity malhotra': '',
  'abhay sharma': '',
  'ashish seth': 'https://www.instagram.com/brilliantseth/',
  'ishan kapoor': 'https://www.instagram.com/ikapsmoi/',
  'vishal gulati & perminder kaur': 'https://www.instagram.com/per_edm/',
  'mark & vallerie': '',
  ishan: '',
  perminder: 'https://www.instagram.com/per_edm/',
  'ibo inu': '',
  'keerti dubey': '',
  'alex k.': '',
  'anshul & renu': '',
  aman: 'https://www.instagram.com/amannagdev/',
  pedro: '',
  kumud: '',
  monica: '',
  'ekansh saxena': 'https://www.instagram.com/ekansh.255/',
  'pulkit chaturvedi': 'https://www.instagram.com/deycalmesuperman/',
  mayur: 'https://www.instagram.com/mayur_r_khemchandani/',
  kushal: 'https://www.instagram.com/kushal_patelll/',
  muskan: '',
};

export function getTravelerInstagramProfile(clientName?: string): string | undefined {
  if (!clientName) return undefined;

  const profileUrl = PROFILES_BY_TRAVELER[clientName.trim().toLowerCase()]?.trim();
  return profileUrl || undefined;
}
