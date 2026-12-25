export const DEMO_PROJECT_ID = 'ali-mchele';

export const DEMO_ACCOUNTS = [
  {
    email: 'test.director@alimchele.example.com',
    name: 'Asha Mhando',
    role: 'director',
    phone: '+255700000101',
    region: 'Dodoma',
    district: 'Dodoma Urban',
    ward: 'Kikuyu',
    street: 'Kilimani Road, Dodoma'
  },
  {
    email: 'test.manager.one@alimchele.example.com',
    name: 'Baraka Mushi',
    role: 'manager',
    phone: '+255700000102',
    region: 'Dodoma',
    district: 'Chamwino',
    ward: 'Chamwino',
    street: 'Hospital Road, Chamwino'
  },
  {
    email: 'test.manager.two@alimchele.example.com',
    name: 'Neema Mwinyi',
    role: 'manager',
    phone: '+255700000103',
    region: 'Morogoro',
    district: 'Morogoro Urban',
    ward: 'Mazimbu',
    street: 'University Road, Morogoro'
  },
  {
    email: 'test.seller.one@alimchele.example.com',
    name: 'Juma Kweka',
    role: 'seller',
    phone: '+255700000104',
    region: 'Dodoma',
    district: 'Dodoma Urban',
    ward: 'Makole',
    street: 'Area C, Dodoma'
  },
  {
    email: 'test.seller.two@alimchele.example.com',
    name: 'Rehema Ally',
    role: 'seller',
    phone: '+255700000105',
    region: 'Dar es Salaam',
    district: 'Ilala',
    ward: 'Upanga',
    street: 'Bibi Titi Road, Dar es Salaam'
  },
  {
    email: 'test.seller.three@alimchele.example.com',
    name: 'Hassan Jafari',
    role: 'seller',
    phone: '+255700000106',
    region: 'Morogoro',
    district: 'Kilosa',
    ward: 'Kilosa',
    street: 'Market Street, Kilosa'
  },
  {
    email: 'test.customer.one@alimchele.example.com',
    name: 'Zawadi Kimaro',
    role: 'customer',
    phone: '+255700000107',
    region: 'Dodoma',
    district: 'Dodoma Urban',
    ward: 'Kikuyu',
    street: 'Mlimwa C, Dodoma'
  },
  {
    email: 'test.customer.two@alimchele.example.com',
    name: 'Peter Mwakalinga',
    role: 'customer',
    phone: '+255700000108',
    region: 'Iringa',
    district: 'Iringa Urban',
    ward: 'Gangilonga',
    street: 'Mkwawa Road, Iringa'
  },
  {
    email: 'test.customer.three@alimchele.example.com',
    name: 'Halima Rashid',
    role: 'customer',
    phone: '+255700000109',
    region: 'Dar es Salaam',
    district: 'Kinondoni',
    ward: 'Mbezi Beach',
    street: 'Africana Road, Dar es Salaam'
  },
  {
    email: 'test.customer.four@alimchele.example.com',
    name: 'David Msuya',
    role: 'customer',
    phone: '+255700000110',
    region: 'Arusha',
    district: 'Arusha Urban',
    ward: 'Sakina',
    street: 'Njiro Road, Arusha'
  }
].map((account) => ({ ...account, isTestData: true, testLabel: 'TEST DATA' }));
