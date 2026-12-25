-- 10. Keep Crema to the major cities of each state, 5 to 12 per state where the state has that many towns.
--     Other towns are switched off, not deleted. To bring one back: Table Editor → cities → "active" = true.

-- Towns added for states that had few spare ones (safe to run again).
insert into public.cities (city, state, lat, lng, span, pages, sort) values
  ('Ziro','Arunachal Pradesh',27.594,93.838,0.04,1,300),
  ('Bomdila','Arunachal Pradesh',27.264,92.424,0.04,1,301),
  ('Thoubal','Manipur',24.638,94.009,0.04,1,302),
  ('Ukhrul','Manipur',25.104,94.361,0.04,1,303),
  ('Jowai','Meghalaya',25.451,92.201,0.04,1,304),
  ('Champhai','Mizoram',23.474,93.326,0.04,1,305),
  ('Kolasib','Mizoram',24.224,92.679,0.04,1,306),
  ('Mokokchung','Nagaland',26.322,94.513,0.04,1,307),
  ('Wokha','Nagaland',26.100,94.259,0.04,1,308),
  ('Ravangla','Sikkim',27.306,88.363,0.04,1,309),
  ('Kailashahar','Tripura',24.332,92.005,0.04,1,310),
  ('Belonia','Tripura',23.251,91.454,0.04,1,311),
  ('Katra','Jammu and Kashmir',32.991,74.932,0.04,1,312),
  ('Nalgonda','Telangana',17.050,79.267,0.05,1,313),
  ('Hazaribagh','Jharkhand',23.993,85.362,0.05,1,314),
  ('Purnia','Bihar',25.778,87.475,0.05,1,315),
  ('Balasore','Odisha',21.494,86.933,0.05,1,316),
  ('Agatti','Lakshadweep',10.857,72.190,0.03,1,317),
  ('Shaheed Dweep','Andaman and Nicobar Islands',11.833,93.033,0.04,1,318),
  ('Nubra','Ladakh',34.553,77.567,0.06,1,319),
  ('Gandhinagar','Gujarat',23.223,72.650,0.05,1,320),
  ('Dwarka','Gujarat',22.240,68.968,0.04,1,321),
  ('Porbandar','Gujarat',21.642,69.609,0.04,1,322),
  ('Navsari','Gujarat',20.951,72.923,0.04,1,323),
  ('Valsad','Gujarat',20.599,72.934,0.04,1,324),
  ('Mehsana','Gujarat',23.588,72.369,0.04,1,325),
  ('Ghaziabad','Uttar Pradesh',28.670,77.400,0.065,2,326)
on conflict (city) do nothing;

update public.cities set active = city in (
  -- Rajasthan
  'Jaipur','Jodhpur','Udaipur','Kota','Ajmer','Bikaner','Alwar','Jaisalmer','Mount Abu','Bhilwara','Sikar','Chittorgarh','Bharatpur',
  -- Delhi, Haryana, Chandigarh
  'Delhi','Chandigarh','Gurugram','Faridabad','Ambala','Karnal','Panipat','Hisar','Rohtak','Kurukshetra',
  -- Uttar Pradesh
  'Lucknow','Noida','Ghaziabad','Agra','Varanasi','Kanpur','Prayagraj','Meerut','Mathura','Gorakhpur','Ayodhya','Bareilly',
  -- Maharashtra, Goa, Gujarat
  'Mumbai','Pune','Nagpur','Nashik','Chhatrapati Sambhajinagar','Kolhapur','Lonavala','Solapur','Amravati','Mahabaleshwar',
  'Goa',
  'Ahmedabad','Surat','Vadodara','Rajkot','Bhavnagar','Jamnagar','Junagadh','Anand','Bhuj','Gandhinagar','Dwarka','Porbandar','Navsari','Valsad','Mehsana',
  -- Madhya Pradesh, Chhattisgarh
  'Indore','Bhopal','Gwalior','Jabalpur','Ujjain','Sagar','Satna','Pachmarhi','Khajuraho',
  'Raipur','Bhilai','Bilaspur','Durg','Korba','Jagdalpur',
  -- Punjab, Himachal, Uttarakhand, J&K, Ladakh
  'Amritsar','Ludhiana','Jalandhar','Patiala','Bathinda','Pathankot','Hoshiarpur',
  'Shimla','Manali','Dharamshala','Kasol','Kullu','Solan','Kasauli','Dalhousie',
  'Dehradun','Rishikesh','Nainital','Mussoorie','Haridwar','Haldwani','Almora',
  'Srinagar','Jammu','Gulmarg','Pahalgam','Anantnag','Katra',
  'Leh','Kargil','Nubra',
  -- South
  'Bengaluru','Mysuru','Mangaluru','Hubballi','Coorg','Belagavi','Udupi','Chikkamagaluru','Hampi',
  'Kochi','Thiruvananthapuram','Kozhikode','Thrissur','Munnar','Alappuzha','Kannur','Varkala',
  'Chennai','Coimbatore','Madurai','Tiruchirappalli','Ooty','Salem','Vellore','Kodaikanal',
  'Puducherry','Karaikal',
  'Hyderabad','Warangal','Karimnagar','Nizamabad','Khammam','Nalgonda',
  'Visakhapatnam','Vijayawada','Tirupati','Guntur','Nellore','Kakinada','Rajahmundry',
  -- East
  'Kolkata','Siliguri','Darjeeling','Durgapur','Asansol','Shantiniketan','Kalimpong',
  'Bhubaneswar','Cuttack','Puri','Rourkela','Sambalpur','Berhampur','Balasore',
  'Patna','Gaya','Muzaffarpur','Bhagalpur','Darbhanga','Purnia',
  'Ranchi','Jamshedpur','Dhanbad','Bokaro','Deoghar','Hazaribagh',
  -- North-east
  'Guwahati','Dibrugarh','Silchar','Jorhat','Tezpur',
  'Shillong','Tura','Sohra','Jowai',
  'Gangtok','Namchi','Pelling','Ravangla',
  'Itanagar','Tawang','Pasighat','Ziro','Bomdila',
  'Kohima','Dimapur','Mokokchung','Wokha',
  'Imphal','Churachandpur','Thoubal','Ukhrul',
  'Aizawl','Lunglei','Champhai','Kolasib',
  'Agartala','Dharmanagar','Kailashahar','Belonia',
  -- Islands and other union territories
  'Port Blair','Swaraj Dweep','Shaheed Dweep',
  'Daman','Silvassa','Diu',
  'Kavaratti','Agatti'
);

-- Fill Gujarat first: browsers refresh due cities in "sort" order.
update public.cities set sort = -100 + sort / 10 where state = 'Gujarat' and sort >= 0;
