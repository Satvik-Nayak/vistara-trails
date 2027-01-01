export const regions=[
['Uttara Kannada & North Karnataka','ಉತ್ತರ ಕನ್ನಡ ಮತ್ತು ಉತ್ತರ ಕರ್ನಾಟಕ'],
['Udupi & Dakshina Kannada','ಉಡುಪಿ ಮತ್ತು ದಕ್ಷಿಣ ಕನ್ನಡ'],
['Coorg','ಕೊಡಗು'],
['Mysore & Chamarajanagar','ಮೈಸೂರು ಮತ್ತು ಚಾಮರಾಜನಗರ'],
['Chikkamagaluru & Shivamogga','ಚಿಕ್ಕಮಗಳೂರು ಮತ್ತು ಶಿವಮೊಗ್ಗ'],
['Hampi & North Karnataka','ಹಂಪಿ ಮತ್ತು ಉತ್ತರ ಕರ್ನಾಟಕ'],
['Bengaluru & Surrounding','ಬೆಂಗಳೂರು ಮತ್ತು ಸುತ್ತಮುತ್ತ'],
['Hassan & Other Regions','ಹಾಸನ ಮತ್ತು ಇತರ ಪ್ರದೇಶಗಳು']];
export const categories=[['Beach','Beach Tourism','ಕಡಲತೀರ ಪ್ರವಾಸ','gokarna'],['Hill','Hill Stations','ಗಿರಿಧಾಮಗಳು','mullayanagiri'],['Waterfall','Waterfalls','ಜಲಪಾತಗಳು','jog-falls'],['Temple','Temple Tourism','ದೇವಾಲಯ ಪ್ರವಾಸ','murudeshwar'],['Heritage','Historical Places','ಐತಿಹಾಸಿಕ ಸ್ಥಳಗಳು','hampi'],['Adventure','Adventure Tourism','ಸಾಹಸ ಪ್ರವಾಸ','yana'],['Nature','Wildlife & Nature','ವನ್ಯಜೀವಿ ಮತ್ತು ಪ್ರಕೃತಿ','bandipur'],['Family','Family Destinations','ಕುಟುಂಬ ಪ್ರವಾಸ','mysore-palace']];
export const styles=[['Family Trip','ಕುಟುಂಬ ಪ್ರವಾಸ','mysore-palace'],['Couple Trip','ದಂಪತಿ ಪ್ರವಾಸ','gokarna'],['Friends Trip','ಸ್ನೇಹಿತರ ಪ್ರವಾಸ','dandeli'],['Pilgrimage Trip','ತೀರ್ಥಯಾತ್ರೆ','murudeshwar'],['School & College Trip','ಶಾಲಾ ಮತ್ತು ಕಾಲೇಜು ಪ್ರವಾಸ','hampi']];
export const statuses=['Received','Reviewing','Quotation sent','Confirmed','In progress','Completed','Cancelled'];
export const payments=['Not recorded','Unpaid','Advance received','Paid','Refunded'];
export const defaults={whatsapp:'',phone:'',email:'',logo:'',address:'Ankola, Uttara Kannada, Karnataka, India',brand:'Vistara Trails'};
export const slug=s=>s.toLowerCase().replace(/'/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

export const tripStyles=data=>Array.isArray(data?.trip_categories)?data.trip_categories.filter(x=>x.active).map(x=>[x.name,x.kn,x.image]):styles.map(([en,kn,photo])=>[en,kn,'/photos/'+photo+'.webp']);
