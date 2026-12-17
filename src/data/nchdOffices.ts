/**
 * NCHD (National Commission for Human Development) district offices.
 * Source: https://www.nchd.org.pk  -> About Us -> District Offices (all regions).
 * Copied verbatim on SOURCE_CHECKED. Phone numbers/addresses are as published by NCHD;
 * some contain typos in the source (the admin data-quality screen flags them).
 * These are seeded as "fallback contact" listings: they are NOT phone-verified.
 *
 * NOTE: this file must not import anything (it is also read by scripts/gen-seed-sql.ts
 * and by the Vercel API functions).
 */
export const SOURCE_URL = 'https://www.nchd.org.pk';
export const SOURCE_CHECKED = '2026-12-17';

export const NCHD_HQ = {
  phone: '051-9216200',
  email: 'info@nchd.org.pk',
  complaints: 'complaint@nchd.org.pk',
  hours_ur: 'پیر تا جمعہ، صبح 9 سے شام 5 بجے',
};

/** [districtKey, label, head, designation, phones, address, flags] */
type Row = [string, string, string, string, string, string, ('po' | 'closed')?];

const PUNJAB: Row[] = [
  ['lahore-po', 'Punjab Provincial Office', 'Sajid Ali', 'A-DOP', '0333-6680522', 'Punjab Curriculum and Text Book Board (PCTB) Building Link Wahdat Road, Lahore', 'po'],
  ['attock', 'Attock', 'Shahzad Hashmi', 'DD', '0300-8606400, 0345-3510047', 'T&T Colony opposite Waqas House Near Army Golf Club, Dhoke Fateh, Fateh jang Road, Attock'],
  ['rawalpindi', 'Rawalpindi', 'Rabia Bibi', 'FO', '0300-8348422', ''],
  ['jhelum', 'Jhelum', 'Muhammad Ramzan', 'AD-E', '0300-7000692', 'Assistant Education Office Chak Shadi Post Office Dariyala Jalip Tehsil Pind Dadan Khan District Jhelum'],
  ['bahawalnagar', 'Bahawalnagar', 'Qaiser Abbas', 'DD-A', '0300-7603265', 'H# 13/A, "W" Block, Model Town, Haroon Abad Road, Bahawalnagar'],
  ['bahawalpur', 'Bahawalpur', 'Abdul Ghaffar', 'DD-A', '0300-6855924', 'H # 8-C St # 6 Model Town A, Bahawalpur'],
  ['bhakkar', 'Bhakkar', 'Muhammad Murad', 'DD-A', '0333-5273053', 'NCHD Office House # 171, Officer Colony Bhakkar'],
  ['mianwali', 'Mianwali', 'Arshad Hussain', 'FO', '0301-5050058', 'NCHD Office Commissioner Annexy Jahaz Chowk Isakhel Road'],
  ['chiniot', 'Chiniot', 'Uzma Fida Khawaja', 'DD', '0300-6621140', 'House No. 27, Street No. 1, Near Passport office, Satellite Town, Chiniot'],
  ['faisalabad', 'Faisalabad', 'Khalid Raffique', 'FO', '0305-7249690', 'Govt. Boy Elementary School near Municipal Degree College Jaranwala Road'],
  ['dgkhan', 'Dera Ghazi Khan', 'Rashid Naseem', 'DD-A', '0334-5340302', 'House No.16-A, Khayaban-e-Sarwar Opposite Hafiz CNG Multan Road DG Khan'],
  ['jhang', 'Jhang', 'Ihsan Ullah Kambooh', 'DD-A', '0300-6007711', 'House number 317/2, Main Street Chaudhary Colony Gojra Road Jhang'],
  ['tobateksingh', 'Toba Tek Singh', 'Rafaqat Ali Anjum', 'FO', '0335-6675859, 0301-3135832', 'Tehsil Kachary Mustafa road near Servant Quarters Tehsil Toba Tek Singh'],
  ['kasur', 'Kasur', 'Ch. Muhammad Ajaz Ahmed', 'DD', '0300-6591525', 'NCHD Office, Near Govt Model High School, M.A Jinnah Road, Kasur'],
  ['lahore', 'Lahore', 'Waheed Aslam', 'FO', '0300-8884815', 'Education Office Hall Road Lahore'],
  ['layyah', 'Layyah', 'Siraj Waseem', 'DD-A', '0333-6448845', 'NCHD Office, House No-342, Near DCO House TDA Colony Layyah'],
  ['lodhran', 'Lodhran', 'Sajid Ali', 'DD', '0333-6680522', 'Suite No II & V, F Block District Complex 100 Chack Lodhran'],
  ['multan', 'Multan', 'Kashif Manzoor', 'DD', '0307-6669555', 'Mouza Islam Abad, street No. 10, Umar Farooq Chowk Zikriya town Chungi No. 6 Multan'],
  ['khanewal', 'Khanewal', 'Asif Iqbal', 'FO', '0303-9289942', 'Old Dispensary Hospital Khanewal'],
  ['muzaffargarh', 'Muzaffargarh', 'Inam Bari', 'DD-A', '0333-6035554', 'NCHD Office Qalandrani House, Imran Colony, DG Khan Road Muzaffargarh'],
  ['narowal', 'Narowal', 'Shahzad Hamayoon', 'DD', '0333-8735022', 'NCHD Office, New Lahore Road AL Raheem Garden Phase 2 Narowal'],
  ['sialkot', 'Sialkot', 'Shafiq Ahmed Khalid', 'FO', '0300-4830091', ''],
  ['gujrat', 'Gujrat', 'Shafqat Hussain', 'FO', '0302-6431716', 'DCO Complex Second Floor Room # 36 Gujrat'],
  ['okara', 'Okara', 'Rana Muhammad Abbas', 'DD', '0300-8115504', 'NCHD Office, Behind Junior Model Girls High School, Near Assistant Commissioner residence, Girls College road Okara'],
  ['pakpattan', 'Pakpattan', 'Rana Muhammad Abbas', 'DD', '0300-8115504', 'House No .210 / S, Street No .7 Green Town, District Pakpattan'],
  ['sahiwal', 'Sahiwal', 'Dilshad Ahmed', 'FO', '0301-7726577', 'DCO Complex Sahiwal'],
  ['rahimyarkhan', 'Rahim Yar Khan', 'Zia ul Qadir', 'DD', '0300-8675001', 'House No 32/B Ali Block, Abbasia Town, Rahim Yar Khan'],
  ['rajanpur', 'Rajanpur', 'Manzoor Hussain', 'DD', '0300-6766557', 'NCHD Office, Sidra Garden, Rajanpur'],
  ['sargodha', 'Sargodha', 'Mehar Omer Draz', 'DD', '0300-6014887', 'House No 119, Office colony Chak Number 47, NB Sargodha'],
  ['khushab', 'Khushab', 'Muhammad Asif', 'FO', '0300-6787373', ''],
  ['mandibahauddin', 'Mandi Bahauddin', 'Muzamil Iqbal', 'FO', '0323-6905907', ''],
  ['sheikhupura', 'Sheikhupura', 'Waheed Ashraf', 'AD-E', '0300-5503410', 'Company Bagh Tehsil Council Sheikhupura'],
  ['gujranwala', 'Gujranwala', 'Amir Ilyas', 'FO', '0321-6431095', 'Higher secondary School For Boys Sheikhupura Bypass Gujranwala'],
  ['nankanasahib', 'Nankana Sahib', 'Waheed Ashraf', 'AD-E', '0300-5503410', 'DCO office, education complex Nankana Sahib'],
  ['hafizabad', 'Hafizabad', 'Ghazanfar Ali', 'FO', '0345-4599435', ''],
  ['vehari', 'Vehari', 'Kashif Manzoor', 'DD', '0307-6669555', 'House No 12-L, Faisal Town, Vehari'],
];

const SINDH: Row[] = [
  ['karachi-po', 'Sindh Provincial Office (Karachi)', 'Hamza Khan Lashari', '', '0333-7336501', 'NCHD Office, Bunglow # 8-N, Block-6, PECHS, Near Govt Girls Secondary School, Karachi', 'po'],
  ['karachi', 'Karachi (Satellite)', 'Waseem Ahmed Jatt', 'ADD', '0333-3151777', 'NCHD Office, Bunglow # 8-N, Block-6, PECHS, Near Govt Girls Secondary School, Karachi'],
  ['dadu', 'Dadu', 'Phelwan Khan Magsi', '', '0333-2912248', 'HDSU Dadu, Housing Society, Daro Road, Near Population Welfare Office, Dadu'],
  ['ghotki', 'Ghotki', 'Qamar-un-Nisa', 'ADD', '0334-2593833', 'NCHD Office, Main Road, Mirpur Mathelo, Distt Ghotki'],
  ['jacobabad', 'Jacobabad', 'Munir Soomro', '', '03337146426', 'NCHD Office Near Male Nursing School, Channa Mohallah, Shikarpur Road, Jacobabad'],
  ['jamshoro', 'Jamshoro', 'M. Yousuf Khan', '', '0333-3869097', 'NCHD Office, H # A-241, Phase-1, S.U.E.C.H.S., Jamshoro'],
  ['kamber', 'Kamber Shahdadkot', 'M. Iqbal Shaikh', '', '0333-7560110', 'NCHD Kamber, H # 315, Nunger Hakro, Bago Dero, By Pass Road, Near Shell Petrol Pump, Kamber Ali Khan'],
  ['kashmor', 'Kashmor', 'Amir Bux', 'ADD', '0333-7284555, 0301-3976108', 'NCHD Office, Main Kashmor Road, Gareebabad Mohalla, Opposite SSGC Office, Kandhkot, Distt Kashmor'],
  ['khairpur', "Khairpur Mir's", 'Abdul Sami Abro', '', '0334-2722302', "NCHD Office, Near Ghari Pul, Canal View, Khairpur Mir's"],
  ['larkana', 'Larkana', 'Ayaz Hussain Shaikh', '', '0313-3668777, 0300-3414415', 'House No. A-78 Near The City School Shaikh Zaid Colony Larkana'],
  ['matiari', 'Matiari', 'Anwar Rajar', '', '0301-3557751', 'HDSU Matiari, Ghousia Colony, Motorway Police office, Main By pass Road, Matiari'],
  ['mirpurkhas', 'Mirpurkhas', 'Waqar Talpur', '', '03335871553', 'Main Youth Development Building, Opposite Comprehensive Higher Secondary School Mirpurkhas, NCHD office 2nd Floor'],
  ['naushahroferoze', 'Naushahro Feroze', 'Riaz Ahmed Agro', 'Act. DO', '0300-8379542', 'HDSU Naushehroferoz, Panhawar House, Near Mono Technical Institute, Mithyani Road, Naushehroferoz'],
  ['sanghar', 'Sanghar', 'Khalil Ullah Memon', '', '0333-2513851, 0344-8329748', 'NCHD Office, Beside Government Girls College T & T Road, Sanghar'],
  ['nawabshah', 'Shaheed Benazirabad', 'Abdul Fattah Moro', '', '0332-3224871', 'HDSU Shaheed Benazirabad, Bunglow # 525, Ghulam Haider Shah Colony, Madressa Road, Qazi Ahmed Road'],
  ['shikarpur', 'Shikarpur', 'Imran Jamali', 'ADD', '0333-7275608', 'NCHD Office, Panj Gali, Pir Nabi Shah Muhalla, Opposite GGPS Haji Fateh Muhammad, Shikarpur'],
  ['sukkur', 'Sukkur', 'Mazhar Shaikh', '', '03337592830', 'NCHD Office, Bunglow B # 99, Block B, Sindhi Akwat Nagar Cooperative Housing Society, Airport Road, Sukkur'],
  ['tandoallahyar', 'Tando Allahyar', 'Javed Mangi', '', '030033372612', 'HDSU, H # 43, Shahbaz Colony, Tando Allahyar'],
  ['tharparkar', 'Tharparkar', 'Ashok Azam', '', '0331-5377169', 'HDSU Tharparkar, Raees Achar Khan Mohallah, Near Old Naka, Naukot Road, Mithi'],
  ['thatta', 'Thatta', 'Muhammad Daim', '', '03326508905', 'NCHD Office, Bunglow B # 167, Hashimabad Housing Society Phase 2, Makli Thatta'],
  ['tmkhan', 'Tando Muhammad Khan', 'Bahadur Ali Bhargari', 'ADD', '0333-2525288', 'Old OPD building, Civil Hospital, Tando Muhammad Khan'],
  ['umerkot', 'Umerkot', 'Hafiz Kapri', '', '03003099925', 'HDSU Umerkot, Mohammad Ibrahim Kunbahr Banglow, Near Dars Mosque, Weharo Road, Umerkot'],
  ['sujawal', 'Sujawal', 'Ghulam Nabi Zaur', 'ADD', '0332-3449860', 'NCHD office Govt boys high school, near DEO primary office, opposite madarsa Qasimia, Sujawal'],
  ['hyderabad', 'Hyderabad', 'Waqas Bin Sami', 'ADD', '0333-5343922', 'NCHD Office, Bungalow # C-8 behind Commissioner house GOR colony Hyderabad'],
];

const KP: Row[] = [
  ['peshawar-po', 'KP Provincial Office', 'Anwar Iqbal', 'DOP-KP (A)', '0345-8860353', 'House No 4, Rehman Society, Babu Ghari Chowk Warsak Road Peshawar', 'po'],
  ['peshawar', 'Peshawar', 'Tahir Sharif', '', '0333-9134593', 'NCHD office, Adjacent Deputy Commissioner Peshawar complex Khyber road Gate No 3 Peshawar'],
  ['nowshera', 'Nowshera', 'Iqtidar', 'OIC', '0333-9844354', 'NCHD Office, Opposite Nowshera Kalan Police Station Tehsil Road Nowshera Kalan'],
  ['mardan', 'Mardan', 'Lal Muhammad', 'OIC', '0300-5720800', 'Room # 8, 2nd Floor, Government Secretariat Building, Mardan'],
  ['charsadda', 'Charsadda', 'Noor Ul Wahab', 'OIC', '0332-9348797', 'Gahri Hamid Gul Mian, Rajjar Bypass Road, Charsadda'],
  ['swabi', 'Swabi', 'Quaid Khan', '', '0302-5563855', 'Opposite Wali CNG, Near PIPS School, Jehangira Road Swabi'],
  ['buner', 'Buner', 'Muhammad Saood', 'OIC', '0300-5701970', 'Near Government High School, Mardan road, Cheena, Buner'],
  ['chitral', 'Chitral', 'Muhammad Afzal Khan', '', '0333-2199047', 'NCHD Near Jama Masjid, Gol Door Chitral'],
  ['upperdir', 'Upper Dir', 'Nasruminllah', '', '0307-8562278', 'Khyber Continental Guests House, Near General Bus stand, Dir Town, Upper Dir'],
  ['lowerdir', 'Lower Dir', 'Muhammad Riaz Khan', 'AD', '0300-3643637', 'Balambat Civil Colony, Near Siraj Plaza, Timargara, Lower Dir'],
  ['swat', 'Swat', 'Fayyez Ahmad', 'OIC', '0334-9319391', 'H # 891, Sector C, Kanju Township, Swat'],
  ['malakand', 'Malakand', 'Abid Ali', 'OIC', '0300-5722474', 'Qaodara road, Dargai Phattak, Dargai, District Malakand'],
  ['shangla', 'Shangla', 'Feroz Shah', '', '0300-5988272, 0333-9483738', 'Lilownai road near forest office, Alpuri Shangla'],
  ['kohat', 'Kohat', 'Amir Muhammad', 'OIC', '0334-8685426', 'NCHD office, House # 83, Sector # 9, KDA, Kohat'],
  ['hangu', 'Hangu', 'Amir Muhammad', 'OIC', '0334-8685426', 'NCHD office, Near DC office, opposite Nazir baba Masjid, Hangu'],
  ['karak', 'Karak', 'Amir Muhammad', 'OIC', '0334-8685426', 'NCHD office, Tehsil Road, Higher Secondary School, LTRC building, Karak'],
  ['lakkimarwat', 'Lakki Marwat', 'Shafi Ud din', 'OIC', '0332-7228424', 'Mohallah Haqdad Abad near Ghareeb Nawaz Stadium, Lakki Marwat'],
  ['bannu', 'Bannu', 'Mehmood Sabir', 'OIC', '0300-5867064', 'Qazi House H.No. 2, Sokari Zabta Khan, Bannu'],
  ['dikhan', 'D.I. Khan', 'Mehboob Alam Khan', 'OIC', '03333-9988603', 'Shah Alam Abad, Near C & W Office, D.I.Khan'],
  ['tank', 'Tank', 'M. Zahir Khan', 'OIC', '0301-8791835, 0345-9830787', 'Old Mall Mandi Near Government High School No.1, Tank City'],
  ['kohistan', 'Kohistan', 'Ahmad Nabi', '', '0320-5033413, 0300-5620370', 'NCHD Office Opposite Taj Hospital CEO road, Komila Kohistan'],
  ['battagram', 'Battagram', 'Abdur Raziq', 'AD Literacy', '0344-8629162', 'Near Sky Hawk Public School, Batagram'],
  ['torghar', 'Torghar', 'Abdur Raziq', 'AD Literacy', '0344-8629162', 'Near Sky Hawk Public School, Batagram'],
  ['mansehra', 'Mansehra', 'Faisal Hussain Khan', 'OIC', '0331-8166242, 0341-9637048', 'House # 16/1 Sector-B MDA Street, Ghazi Kot Mansehra'],
  ['abbottabad', 'Abbottabad', 'Mahab Gul', 'OIC', '0333-9424044', 'Govt. Middle School Aspadar village Kakul Abbottabad'],
  ['haripur', 'Haripur', 'Mahab Gul', 'OIC', '0333-9424044', 'Room # B-304 and 312 Third floor, District Secretariat, D stop, GT road Haripur'],
  ['mohmand', 'Mohmand', 'Rehan Shah', 'OIC', '0345-9111008', 'NCHD Office at Doctor Hostel DHQ Hospital Ghallanai, Mohmand'],
  ['khyber', 'Khyber', 'Fazli Wadood', 'OIC', '0332-9076007', 'NCHD office Govt Institute for Teachers Education Jamrud Khyber'],
];

const BALOCHISTAN: Row[] = [
  ['quetta-po', 'Balochistan Provincial Office', 'Arifa Saleem', 'Deputy Director', '0333-7849148', 'NCHD Provincial Office, H. No. 210/129-B Jinnah Town, Samungli Road Quetta', 'po'],
  ['quetta', 'Quetta', 'Abdul Razik Kasi', 'Acting DO', '0300-3844779', 'H. No. C1 Gulshan e Aziz Housing Scheme Opposite FC School, Killi Barat Road Jinnah Town Quetta'],
  ['barkhan', 'Barkhan', 'Abdul Wahid', 'Acting DD', '0333-8556579', 'NCHD Office Near DC House DG Khan Road Barkhan'],
  ['bolan', 'Bolan (Kachhi)', 'Din Mohammad Shahwani', 'Acting DD', '0333-7836248', 'NCHD Bolan at Dhadar opp. Education office Rind Ali Road Dhadar'],
  ['chagai', 'Chagai', 'Qazi Salah ud Din', 'Acting DD', '0346-8744339, 0333-7913763', 'NCHD office, Balochi Street, Near Railway Police station Dalbandin'],
  ['gwadar', 'Gwadar', 'Nazeer Ahmed', 'Acting DD', '0321-7559682', 'NCHD Office Newtown Phase-1, plot # G-269 street no.13 Gwadar'],
  ['jaffarabad', 'Jaffarabad', 'Shabir Hussain Magsi', 'Deputy Director', '0334-7175367, 03455050548', 'NCHD Office Near Behrani Chowk Shaheed Murad Colony Dera Allahyar'],
  ['jhalmagsi', 'Jhal Magsi', 'Shabir Hussain Magsi', 'Deputy Director', '0334-7175367, 03455050548', 'NCHD Jhal Magsi, Maachi Mohla Gandawah'],
  ['kalat', 'Kalat', 'Ghulam Farooq', 'Acting DD', '0333-7957765', 'NCHD Office Pass Sher, Main RCD Road, Kalat'],
  ['kech', 'Kech (Turbat)', 'Altaf Sakhi', 'Deputy Director', '0334-2486403', 'NCHD Office Adjacent Govt. Girls Middle High School, College Road Turbat'],
  ['khuzdar', 'Khuzdar', 'Shujahat Ali', 'Acting DD', '0333-3657767', '1st Floor NCHD Office, ZTBL Building, Near PTDC Motel Main RCD Road Khuzdar'],
  ['qilaabdullah', 'Qila Abdullah', 'Malik Abdul Manan', 'Acting DD', '0307-3710885', 'NCHD Office, Power House Road near Hayee Medical Center Chaman'],
  ['qilasaifullah', 'Qila Saifullah', 'Hamid Ullah', 'Acting DD', '0333-4678244', 'NCHD Office Near Police Station, Haji Afzal Jogizai House, Qila Saifullah'],
  ['loralai', 'Loralai', 'Abdul Rehman', 'Acting DD', '0334-2322073', 'NCHD Office Near NADRA Office Serkary Bagh Tehsil Road Loralai'],
  ['mastung', 'Mastung', 'Ghulam Moinuddin', 'Deputy Director', '0332-7805550', 'NCHD office Stadium road Opposite Elementary College Mastung'],
  ['nasirabad', 'Nasirabad', 'Haji Hamad Ullah Lehri', 'Acting DD', '0302-3859976', 'NCHD Mazdoor chowk, Sadiq Umrani road, Dera Murad Jamali'],
  ['pishin', 'Pishin', 'Mohib Ullah Kakar', 'Acting DD', '0333-7879258', 'NCHD Office House No. 5 second street Teacher Colony near Karbala Bus Stand Band Road Pishin'],
  ['panjgur', 'Panjgur', '', 'Under DD Kech', '0334-2486403', 'NCHD Sub-Office, Old PIA Booking Office Chetkan Sordo Road Panjgur'],
  ['sibi', 'Sibi', 'Muhammad Aslam Jatoi', 'Acting DD', '0336-3700771', 'NCHD office near Radio Station Luni Road Sibi'],
  ['zhob', 'Zhob', 'Abdul Razaq', 'Acting DD', '0333-8167662', 'NCHD Office Near Dr. Muhammad Shah Clinic Eid Gah Road Zhob'],
  ['ziarat', 'Ziarat', 'Azeem Khan', 'Acting DD', '0332-7903254', 'NCHD Office, Shalimar Hotel Quetta Road, Ziarat'],
  ['lasbela', 'Lasbela', 'Fakhrul Islam', 'ADF', '0333-3650475', 'NCHD Office Main RCD Road, Uthal District Lasbela'],
  ['kharan', 'Kharan', 'Shahzada Allaudin', 'Acting DD', '0333-7895160', 'NCHD Near DC Complex Girls College Road Kharan'],
  ['musakhel', 'Musakhel', 'Mohammad Rafiq', 'Acting DD', '0333-5628555', 'NCHD Office Haji Toor House Madrasa Road New Bazar Musakhail'],
  ['noshki', 'Noshki', 'Ghulam Moinuddin', 'Under DD Kalat', '0332-7805550', 'NCHD Office Near Chagai Malashia Camp New Qazi Abad Bazar Noshki'],
  ['awaran', 'Awaran', 'Irshad Ahmed', 'Acting DD', '0333-3224195', 'HDSU Awaran, Behind United Bank Limited Main Bazar Awaran'],
];

const GB: Row[] = [
  ['gilgit', 'Gilgit (GB Provincial Office)', 'Ijlal Hussain', 'Focal Person / DGM', '0346-5006809', 'Imam Yar Baig House Nawaz Sharif Colony Near General Bus Stand FC Road Jutial Gilgit', 'po'],
  ['diamer', 'Diamer', 'Hashmatullah', 'Focal Person / DGM', '0345-5535302', 'Babu Jan House Circle Colony Near Main Water Tank Chilas'],
  ['astore', 'Astore', 'Shaib Khan', 'Focal Person / DGM', '0355-5614015', 'Eidgah, Astore'],
  ['skardu', 'Skardu', 'Mohammad Iqbal', 'Focal Person / DGM', '0346-8483109', 'Wazir Naseem Road Aliabad Satellite Town Skardu'],
  ['ghanche', 'Ghanche', 'Nood Ali', 'Focal Person / DGM', '0355-5758888', 'Mahla Mirpisar, Near Oxford Public School, Khaplu Paeen, Ghanche'],
  ['ghizer', 'Ghizer', 'Shahana Bibi', 'Focal Person / DGM', '0355-5233011', 'Near Session Court Main Bazar Gahkuch Ghizer'],
];

const AJK: Row[] = [
  ['muzaffarabad-po', 'AJK Provincial Office', 'Shahid Rasheed', 'SGM', '0332-5140706', 'D-78, Street # 14, Upper Chatter Housing Scheme, Muzaffarabad', 'po'],
  ['rawalakot', 'Rawalakot (Poonch)', 'Basharak Khan', 'Acting DD Operation', '0321-5514713', 'House # D 57, Near Shaheen Girls Hostel, PDA Housing Scheme Rawalakot'],
  ['kotli', 'Kotli', 'Shahid Rashid', 'Acting DD Operation', '0345-5489706', 'House # A-51, Near AJK Ex-PM House, Housing Scheme Kotli'],
  ['muzaffarabad', 'Muzaffarabad', 'Shahid Aziz Awan', 'Acting DD Operation', '03005600412', 'D-78, Street # 14, Upper Chatter Housing Scheme, Muzaffarabad'],
  ['neelum', 'Neelum', 'Imran Ali Bukhari', 'DD F&A', '03557301977, 03345296036', 'Danish Mumtaz House, Near Girls Degree College, Chakmuqam, Athmuqam, Neelum'],
  ['hattian', 'Hattian Bala', 'Sajid Hussain Kazim', 'AD Literacy', '03465170334', 'NCHD Office Hattian Bala, Near SCO Exchange, Dhani Shah Dara'],
  ['bagh', 'Bagh', 'M. Zubair Khan', '', '03450510125', 'NCHD Office, Hassain Abad Colony, Near Turky Mosque, Bagh'],
  ['haveli', 'Haveli', 'Waheed Qadir', 'DPML', '0355-6302149', 'Gharbi Bazar, By Pass road, Near NADRA Office, Haveli Kahuta'],
  ['bhimber', 'Bhimber', 'Shahid Rafique', 'Acting AD Education', '0345-5489706', 'Haji Mohammad Younas House, Mohala Qasim Abad, Near Eid Gah Bhimber'],
];

export type ProvinceKey = 'punjab' | 'sindh' | 'kp' | 'balochistan' | 'gb' | 'ajk' | 'ict';

export interface NchdOffice {
  id: string;
  province: ProvinceKey;
  district: string; // district key (areas.ts); provincial offices map to their city district
  label_en: string;
  head: string;
  designation: string;
  phones: string[];
  address_en: string;
  is_provincial: boolean;
}

function build(province: ProvinceKey, rows: Row[]): NchdOffice[] {
  return rows.map(([key, label, head, designation, phones, address, flag]) => ({
    id: `nchd-${key}`,
    province,
    district: key.replace(/-po$/, ''),
    label_en: label,
    head,
    designation,
    phones: phones.split(',').map((p) => p.trim()).filter(Boolean),
    address_en: address,
    is_provincial: flag === 'po',
  }));
}

export const NCHD_OFFICES: NchdOffice[] = [
  ...build('punjab', PUNJAB),
  ...build('sindh', SINDH),
  ...build('kp', KP),
  ...build('balochistan', BALOCHISTAN),
  ...build('gb', GB),
  ...build('ajk', AJK),
];
