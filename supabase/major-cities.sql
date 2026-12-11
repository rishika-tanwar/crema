-- 10. Keep Crema to the major cities of each state (smaller towns are switched off, not deleted).
--     To bring a town back: Table Editor → cities → set "active" to true.
update public.cities set active = city in (
  'Jaipur','Jodhpur','Udaipur','Kota','Ajmer','Bikaner','Alwar','Jaisalmer',
  'Delhi','Gurugram','Faridabad','Ambala',
  'Lucknow','Noida','Agra','Varanasi','Kanpur','Prayagraj',
  'Mumbai','Pune','Nagpur','Nashik','Chhatrapati Sambhajinagar',
  'Goa','Ahmedabad','Surat','Vadodara','Rajkot',
  'Indore','Bhopal','Gwalior','Jabalpur','Raipur','Bhilai',
  'Chandigarh','Amritsar','Ludhiana','Jalandhar',
  'Shimla','Manali','Dharamshala','Dehradun','Rishikesh','Nainital',
  'Srinagar','Jammu','Leh',
  'Bengaluru','Mysuru','Mangaluru','Hubballi',
  'Kochi','Thiruvananthapuram','Kozhikode',
  'Chennai','Coimbatore','Madurai','Puducherry',
  'Hyderabad','Warangal','Visakhapatnam','Vijayawada','Tirupati',
  'Kolkata','Siliguri','Darjeeling','Bhubaneswar','Cuttack','Puri',
  'Patna','Gaya','Ranchi','Jamshedpur',
  'Guwahati','Shillong','Gangtok','Itanagar','Kohima','Imphal','Aizawl','Agartala',
  'Port Blair','Daman','Kavaratti'
);
