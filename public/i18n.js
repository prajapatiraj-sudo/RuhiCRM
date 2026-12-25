// Shared English / ગુજરાતી strings. t("key") returns the current language's text.
const I18N = {
  en: {
    shop: "Ruhi Computer",
    tagline: "Online Services & Computer Solutions",
    services: "Services", track: "Track request", privacy: "Privacy",
    apply: "Apply", fee: "Fee", onRequest: "Ask at shop",
    yourDetails: "Your details", name: "Full name", mobile: "Mobile number", email: "Email (optional)",
    address: "Address (optional)", details: "Anything else we should know? (optional)",
    serviceDetails: "Service details", documents: "Documents", required: "required", optional: "optional",
    photo: "Passport-size photo", photoHint: "Clear face, plain background. Use camera or gallery.",
    signature: "Signature", signHint: "Sign inside the box with your finger or mouse.", clear: "Clear",
    chooseFile: "Choose file / take photo", fileHint: "JPG, PNG or PDF, max 5 MB",
    consentTitle: "Consent",
    consentText: "I agree that Ruhi Computer may use the details and documents above only to provide this service and to contact me about it. Documents are deleted {days} days after the request is closed, or earlier if I ask.",
    readPrivacy: "Read privacy notice",
    submit: "Submit request", submitting: "Submitting…", uploading: "Uploading",
    back: "Back", retry: "Try again",
    doneTitle: "Request submitted!", doneText: "Save your tracking ID. Use it with your mobile number to check status.",
    trackingId: "Tracking ID", copy: "Copy", copied: "Copied", trackNow: "Track now", newRequest: "New request",
    checkStatus: "Check status", notFound: "No request found",
    status: "Status", lastUpdate: "Last update", remark: "Message from shop", submittedOn: "Submitted on",
    errName: "Please enter your name", errMobile: "Enter a valid 10-digit mobile number",
    errConsent: "Please accept the consent to continue", errRequired: "Required",
    errPhoto: "Please add your photo", errSign: "Please sign in the box", errType: "Only JPG, PNG, WEBP or PDF", errSize: "File is larger than 5 MB",
    privacyTitle: "Privacy notice",
    privacyBody: `<p><b>What we collect:</b> your name, mobile number, and only the details, documents, photo and signature that the selected service needs. Email and address are optional.</p>
      <p><b>Why:</b> only to complete the service you asked for, to contact you about it, and to keep a record of the work done.</p>
      <p><b>Who sees it:</b> only Ruhi Computer staff. Where a service requires it (e.g. a government form), we submit your details to that department's official portal. We never sell or share your data for marketing.</p>
      <p><b>How long:</b> uploaded documents, photo and signature are deleted automatically {days} days after your request is closed. Basic contact details are kept as a customer record.</p>
      <p><b>Your rights:</b> you can ask us to correct or delete your data, or withdraw consent, at any time by contacting the shop.</p>
      <p><b>Please do not upload</b> your full Aadhaar number. If Aadhaar is needed as proof, upload a <b>masked Aadhaar</b> (only last 4 digits visible), which you can download from the UIDAI website.</p>`,
    close: "Close",
    // status names
    st_submitted: "Received", st_in_review: "Under review", st_docs_needed: "Documents needed", st_in_progress: "In progress",
    st_completed: "Completed", st_rejected: "Rejected", st_cancelled: "Cancelled",
    // admin
    login: "Login", password: "Password", wrongPassword: "Wrong username or password", logout: "Logout",
    dashboard: "Dashboard", requests: "Requests", enquiries: "Enquiries", customers: "Customers",
    addEnquiry: "+ Enquiry", addCustomer: "+ Customer", addService: "+ Service",
    all: "All", open: "Open", search: "Search name / mobile / ID…",
    totalCustomers: "Customers", totalEnquiries: "Enquiries", openRequests: "Open requests", followupsDue: "Follow-ups due",
    todaysFollowups: "Today's follow-ups", noFollowups: "No pending follow-ups 🎉", latestRequests: "Latest open requests",
    nothing: "Nothing here yet",
    en_new: "New", en_followup: "Follow-up", en_converted: "Converted", en_lost: "Lost",
    save: "Save", cancel: "Cancel", edit: "Edit", delete: "Delete",
    updateStatus: "Update status", note: "Note", showToCustomer: "Show this note to customer",
    internalNotes: "Internal notes (staff only)", files: "Files", noFiles: "No files",
    deleteDocs: "Delete documents", docsDeleted: "Documents deleted on", timeline: "Timeline",
    confirmDeleteDocs: "Delete all uploaded documents of this request? This cannot be undone.",
    confirmDelete: "Delete permanently? This cannot be undone.",
    confirmDeleteCustomer: "This deletes the customer, all enquiries, requests and documents. Continue?",
    nameEn: "Name (English)", nameGu: "Name (ગુજરાતી)", descEn: "Description (English)", descGu: "Description (ગુજરાતી)",
    docsList: "Documents (one per line: English | ગુજરાતી, start with * if required)",
    fieldsList: "Extra questions (one per line: English | ગુજરાતી, start with * if required)",
    needsPhoto: "Needs photo", needsSign: "Needs signature", active: "Active (visible to customers)", sortOrder: "Sort order",
    customerPortal: "Customer portal ↗", photoMaker: "Passport photo ↗", source: "Source", budget: "Budget (₹)", nextFollowup: "Next follow-up",
    subject: "What do they need? *", newCustomer: "— New customer —", customer: "Customer", addNote: "Add note",
    callNote: "What did the customer say?", whatsapp: "WhatsApp",
    settings: "Settings", shopPhone: "Shop phone", shopEmail: "Shop email", shopAddress: "Shop address", saved: "Saved ✓",
    settingsHint: "Shown to customers on the privacy notice as the contact for data questions and deletion requests.",
    contactUs: "Contact for data questions / deletion",
    heroTitle: "Government & online services, made simple",
    photoTool: "Passport Photo Maker", photoToolDesc: "Make passport size photos and print them on 4×6 paper.", noLogin: "No login needed", openTool: "Open",
    govForms: "Government Forms", govFormsDesc: "Download Aadhaar, PAN, voter, ration card, RTO and certificate forms to print and fill by hand.",
    manageForms: "Manage forms", addForm: "Add form", searchForms: "Search: Aadhaar, PAN, income, ration…", allForms: "All",
    formsHint: "Forms are taken from official websites. Government offices change them from time to time, so check with the office if a form is refused.",
    formsElsewhere: "Form not listed?", formsElsewhereSub: "PF claim forms and online-only services are on the official websites below.",
    formDated: "Dated {date}", officialSource: "Official source ↗", confirmOffice: "Office copy — confirm before use",
    viewPrint: "View / Print", downloadPdf: "Download", formsFailed: "Could not load the forms.", tryAgain: "Try again",
    category: "Category", formMonth: "Form dated (month)", officialLink: "Official link", confirmFlag: "Show “confirm with office before use”",
    markChecked: "I checked today that this is the current form", lastChecked: "Last checked", pdfFile: "PDF file (up to 10 MB)",
    replacePdf: "Upload a new PDF to replace", noPdf: "No PDF yet", hidden: "hidden", openPdf: "Open current PDF",
    jobsTitle: "Gujarat Jobs", jobsDesc: "Today's government, private and walk-in interview vacancies in Gujarat: posts, age, qualification and last date.",
    manageJobs: "Jobs", addJob: "Add job", searchJobs: "Search: clerk, police, ITI, Ahmedabad…", allJobs: "All",
    job_govt: "Government", job_private: "Private", job_walkin: "Walk-in interview", showClosed: "Also show jobs closed in the last 30 days",
    jobsAsOf: "Showing open vacancies on {date}. Check the official notification before applying.",
    posts: "Posts", ageLimit: "Age", years: "years", upTo: "up to {n}", from: "from {n}", salary: "Salary", qualification: "Qualification",
    startDate: "Start date", lastDate: "Last date", interviewDate: "Interview date", interviewAt: "Time and place", feeLabel: "Fee", advtNo: "Advt. no.",
    officialNotice: "Official notification", applyNow: "Apply", moreInfo: "More info",
    dayLeft: "1 day left", daysLeft: "{n} days left", lastDayToday: "Last day today", noLastDate: "No fixed last date", closedOn: "Closed {date}",
    noJobs: "No vacancies to show right now.", noJobs_govt: "No government vacancies added yet. Check the official portals below.",
    noJobs_private: "No private jobs added yet. Check Anubandham below.", noJobs_walkin: "No walk-in interviews added yet. Check Anubandham below.",
    jobsPortals: "Official job websites", jobsPortalsSub: "Full lists and application forms are on these sites.",
    jobKind: "Type", jobTitle: "Job title", jobOrg: "Organisation / company", jobLocation: "Place", jobPosts: "Number of posts", jobQual: "Qualification",
    ageMin: "Minimum age", ageMax: "Maximum age", ageNote: "Age note (cut-off date, relaxation)", jobFee: "Application fee", jobStart: "Start date",
    jobEnd: "Last date (walk-in: interview date)", jobInterview: "Walk-in: time and venue", jobDetails: "Other details", jobSource: "Official notification link",
    jobApply: "Apply / information link", jobsHintAdmin: "Add new vacancies every day from the official notification. A job disappears from the public page after its last date.",
    closedBadge: "closed",
    cat_aadhaar: "Aadhaar", cat_pan: "PAN card", cat_voter: "Voter ID", cat_ration: "Ration card", cat_cert: "Certificates & schemes",
    cat_rto: "Licence & vehicle", cat_passport: "Passport", cat_other: "Other",
    heroSub: "Apply from your phone, upload documents securely and track your request — no need to stand in line.",
    searchServices: "Search services — PAN, form, repair…", allServices: "All services", noMatch: "No matching service.",
    cantFind: "Can't find your service?", cantFindSub: "Apply under \"Other / Any Online Service\" and tell us what you need.",
    howItWorks: "How it works",
    how1: "Choose a service", how1d: "Pick from the list, or choose Other for anything else.",
    how2: "Fill details & upload", how2d: "Photo, signature and documents — straight from your phone.",
    how3: "Track your request", how3d: "Get a tracking ID and see updates anytime.",
    secureNote: "Your documents are private — only shop staff can see them, and they are deleted automatically after the work is done.",
    stepDetails: "Details", stepDocuments: "Documents", stepReview: "Review",
    next: "Continue", prev: "Back", stepOf: "Step {n} of 3",
    otherDocs: "Other documents", addDocument: "Add another document", docName: "Document name (e.g. Ration card)",
    remove: "Remove", noDocsNeeded: "No documents are required for this service. You can still add any document below.",
    optionalPhoto: "Photo (optional)", optionalSign: "Signature (optional)", addSignature: "Add signature",
    reviewTitle: "Check your details", applyingFor: "Applying for", needHelp: "Need help?", callUs: "Call us",
    viewDetails: "View details", requiredDocs: "Documents required",
    slip: "Acknowledgement slip", printSlip: "Download / Print slip", slipTitle: "Acknowledgement Slip",
    applicant: "Applicant", docsReceived: "Documents received", serviceLbl: "Service",
    slipNote: "Keep this slip safe. To check status, scan the QR code or visit {url} and enter your Tracking ID and mobile number.",
    slipFooter: "This is a computer-generated acknowledgement of your application. It is not a payment receipt.",
    printedOn: "Printed on", slipHint: "On the print screen choose \"Save as PDF\" to download.",
    stageOverview: "Requests by stage", todayNew: "New today", thisWeek: "Last 7 days", completedMonth: "Completed this month",
    completedToday: "Completed today", totalRequests: "Total requests", serviceReport: "Service-wise report", total: "Total",
    recentActivity: "Recent activity", waUpdate: "WhatsApp update", shareWhatsApp: "Share on WhatsApp",
    sharePortal: "Share portal on WhatsApp", portalLink: "Customer portal link", copyLink: "Copy link",
    colId: "Tracking ID", colCustomer: "Customer", colService: "Service", colStatus: "Status", colDate: "Received", colUpdated: "Updated",
    waAfterSave: "Saved ✓ Send this update to the customer on WhatsApp?", allServicesFilter: "All services",
    waMsg: "Hello {name},\nUpdate from *Ruhi Computer* 🙏\n\n*Service:* {service}\n*Tracking ID:* {code}\n*Status:* {status}{remark}\n\nTrack status: {track}\nDownload slip: {slip}\n\nFor help call {phone}.",
    waRemark: "\n*Message:* {remark}",
    waSelf: "My application at *Ruhi Computer*\n*Service:* {service}\n*Tracking ID:* {code}\n\nTrack status: {track}\nSlip: {slip}",
    waPortal: "Apply online at *Ruhi Computer* — PAN card, online forms, printing, computer repair and more. English & ગુજરાતી.\n{url}\n📞 {phone}",
    // roles, team, income
    username: "Username", team: "Team", addUser: "Add user", role: "Role", roleAdmin: "Admin", roleStaff: "Staff",
    roleHint: "Staff can fill requests for customers, update status and amounts, and handle enquiries. Only Admin sees income, and can edit services, settings and team, and delete records.",
    teamHint: "People who can log in. The owner can always log in with username \"admin\" and the main password.",
    activeUser: "Active (can log in)", inactive: "Inactive", newPassword: "New password", newPasswordHint: "Leave empty to keep the current password.",
    lastLogin: "Last login", neverLoggedIn: "Never logged in", noUsers: "No team members yet",
    userDeactivated: "This user has past work, so they were deactivated instead of deleted.",
    newRequestShop: "New request", createdBy: "Filled by", online: "Customer (online)", internal: "internal",
    colAmount: "Amount", amountReceived: "Amount received (₹)", amountHint: "Enter when the customer pays.", recordedBy: "Recorded by",
    income: "Income", incomeHint: "Only admins see this", incomeToday: "Today", incomeYesterday: "Yesterday", income7: "Last 7 days", incomeMonth: "This month",
    incomeByStaff: "Collected by", incomeByDay: "Day-wise", incomeByService: "Service-wise (this month)", entries: "entries", today: "Today", thisMonth: "This month",
    staffMode: "Shop mode", staffModeText: "Logged in as {name}. You are filling this request for a customer.", backToAdmin: "Back to admin",
    attendance: "Attendance", clockIn: "Clock in", clockOut: "Clock out", clockedInSince: "Clocked in since {time}", notClockedIn: "Not clocked in",
    todayWorked: "Worked today", gettingLocation: "Getting location…", locDenied: "Location permission is blocked. Allow location for this site in the browser settings and try again.",
    locFailed: "Could not get your location. Turn on GPS / location and try again.", atShop: "At shop", away: "away", stillIn: "Still in",
    hours: "Hours", attDay: "Day", attMonth: "Month", allStaff: "All staff", monthSummary: "Month summary", daysPresent: "Days present",
    avgPerDay: "Avg / day", awayEntries: "Away from shop", attEditHint: "Correct the times if someone forgot to clock out. Times are in IST.",
    attNoteHint: "Reason for change (optional)", shopLocation: "Shop location (for attendance)",
    shopLocationHint: "Stand inside the shop and tap \"Use my current location\". Clock-ins farther than the radius are flagged.",
    shopRadius: "Allowed distance (metres)", useMyLocation: "Use my current location", staffLogin: "Staff login", myDashboard: "Dashboard",
  },
  gu: {
    shop: "રુહી કમ્પ્યુટર",
    tagline: "ઓનલાઇન સેવાઓ અને કમ્પ્યુટર સોલ્યુશન્સ",
    services: "સેવાઓ", track: "અરજીની સ્થિતિ", privacy: "ગોપનીયતા",
    apply: "અરજી કરો", fee: "ફી", onRequest: "દુકાને પૂછો",
    yourDetails: "તમારી વિગતો", name: "પૂરું નામ", mobile: "મોબાઇલ નંબર", email: "ઇમેઇલ (વૈકલ્પિક)",
    address: "સરનામું (વૈકલ્પિક)", details: "બીજી કોઈ માહિતી? (વૈકલ્પિક)",
    serviceDetails: "સેવાની વિગતો", documents: "દસ્તાવેજો", required: "જરૂરી", optional: "વૈકલ્પિક",
    photo: "પાસપોર્ટ સાઇઝ ફોટો", photoHint: "ચહેરો સ્પષ્ટ, સાદી પૃષ્ઠભૂમિ. કેમેરા અથવા ગેલેરીમાંથી.",
    signature: "સહી", signHint: "બોક્સમાં આંગળી અથવા માઉસથી સહી કરો.", clear: "ભૂંસો",
    chooseFile: "ફાઇલ પસંદ કરો / ફોટો લો", fileHint: "JPG, PNG અથવા PDF, વધુમાં વધુ 5 MB",
    consentTitle: "સંમતિ",
    consentText: "હું સંમત છું કે રુહી કમ્પ્યુટર ઉપરની વિગતો અને દસ્તાવેજોનો ઉપયોગ ફક્ત આ સેવા આપવા અને તે અંગે મારો સંપર્ક કરવા માટે કરી શકે છે. અરજી બંધ થયાના {days} દિવસ પછી, અથવા હું કહું તો તે પહેલાં, દસ્તાવેજો કાઢી નાખવામાં આવશે.",
    readPrivacy: "ગોપનીયતા સૂચના વાંચો",
    submit: "અરજી સબમિટ કરો", submitting: "સબમિટ થઈ રહ્યું છે…", uploading: "અપલોડ થઈ રહ્યું છે",
    back: "પાછા", retry: "ફરી પ્રયાસ કરો",
    doneTitle: "અરજી સબમિટ થઈ ગઈ!", doneText: "તમારો ટ્રેકિંગ ID સાચવી રાખો. મોબાઇલ નંબર સાથે સ્થિતિ જોવા માટે તેનો ઉપયોગ કરો.",
    trackingId: "ટ્રેકિંગ ID", copy: "કૉપી", copied: "કૉપી થયું", trackNow: "સ્થિતિ જુઓ", newRequest: "નવી અરજી",
    checkStatus: "સ્થિતિ તપાસો", notFound: "કોઈ અરજી મળી નથી",
    status: "સ્થિતિ", lastUpdate: "છેલ્લો સુધારો", remark: "દુકાન તરફથી સંદેશ", submittedOn: "સબમિટ તારીખ",
    errName: "કૃપા કરીને તમારું નામ લખો", errMobile: "સાચો 10 અંકનો મોબાઇલ નંબર લખો",
    errConsent: "આગળ વધવા સંમતિ સ્વીકારો", errRequired: "જરૂરી",
    errPhoto: "કૃપા કરીને ફોટો ઉમેરો", errSign: "કૃપા કરીને બોક્સમાં સહી કરો", errType: "ફક્ત JPG, PNG, WEBP અથવા PDF", errSize: "ફાઇલ 5 MB કરતાં મોટી છે",
    privacyTitle: "ગોપનીયતા સૂચના",
    privacyBody: `<p><b>અમે શું લઈએ છીએ:</b> તમારું નામ, મોબાઇલ નંબર અને પસંદ કરેલી સેવા માટે જરૂરી હોય તેટલી જ વિગતો, દસ્તાવેજો, ફોટો અને સહી. ઇમેઇલ અને સરનામું વૈકલ્પિક છે.</p>
      <p><b>શા માટે:</b> ફક્ત તમે માંગેલી સેવા પૂરી કરવા, તે અંગે તમારો સંપર્ક કરવા અને કરેલા કામનો રેકોર્ડ રાખવા.</p>
      <p><b>કોણ જોઈ શકે:</b> ફક્ત રુહી કમ્પ્યુટરનો સ્ટાફ. જ્યાં સેવા માટે જરૂરી હોય (જેમ કે સરકારી ફોર્મ), ત્યાં અમે તમારી વિગતો તે વિભાગના સત્તાવાર પોર્ટલ પર સબમિટ કરીએ છીએ. માર્કેટિંગ માટે અમે ક્યારેય તમારો ડેટા વેચતા કે શેર કરતા નથી.</p>
      <p><b>કેટલો સમય:</b> અપલોડ કરેલા દસ્તાવેજો, ફોટો અને સહી અરજી બંધ થયાના {days} દિવસ પછી આપમેળે કાઢી નાખવામાં આવે છે. મૂળભૂત સંપર્ક વિગતો ગ્રાહક રેકોર્ડ તરીકે રહે છે.</p>
      <p><b>તમારા અધિકારો:</b> દુકાનનો સંપર્ક કરીને તમે ગમે ત્યારે તમારો ડેટા સુધારવા કે કાઢી નાખવા, અથવા સંમતિ પાછી ખેંચવા કહી શકો છો.</p>
      <p><b>કૃપા કરીને</b> તમારો પૂરો આધાર નંબર અપલોડ કરશો નહીં. જો આધાર પુરાવા તરીકે જોઈએ, તો <b>માસ્ક્ડ આધાર</b> (ફક્ત છેલ્લા 4 અંક દેખાય) અપલોડ કરો, જે UIDAI વેબસાઇટ પરથી ડાઉનલોડ થાય છે.</p>`,
    close: "બંધ કરો",
    st_submitted: "મળી ગઈ", st_in_review: "તપાસ ચાલુ", st_docs_needed: "દસ્તાવેજો જોઈએ", st_in_progress: "કામ ચાલુ",
    st_completed: "પૂર્ણ", st_rejected: "નામંજૂર", st_cancelled: "રદ",
    login: "લોગિન", password: "પાસવર્ડ", wrongPassword: "ખોટું યુઝરનેમ અથવા પાસવર્ડ", logout: "લોગઆઉટ",
    dashboard: "ડેશબોર્ડ", requests: "અરજીઓ", enquiries: "પૂછપરછ", customers: "ગ્રાહકો",
    addEnquiry: "+ પૂછપરછ", addCustomer: "+ ગ્રાહક", addService: "+ સેવા",
    all: "બધું", open: "ખુલ્લી", search: "નામ / મોબાઇલ / ID શોધો…",
    totalCustomers: "ગ્રાહકો", totalEnquiries: "પૂછપરછ", openRequests: "ખુલ્લી અરજીઓ", followupsDue: "બાકી ફોલો-અપ",
    todaysFollowups: "આજના ફોલો-અપ", noFollowups: "કોઈ ફોલો-અપ બાકી નથી 🎉", latestRequests: "નવી ખુલ્લી અરજીઓ",
    nothing: "હજુ કંઈ નથી",
    en_new: "નવી", en_followup: "ફોલો-અપ", en_converted: "ગ્રાહક બન્યા", en_lost: "ગુમાવ્યા",
    save: "સાચવો", cancel: "રદ કરો", edit: "ફેરફાર", delete: "કાઢી નાખો",
    updateStatus: "સ્થિતિ બદલો", note: "નોંધ", showToCustomer: "આ નોંધ ગ્રાહકને બતાવો",
    internalNotes: "આંતરિક નોંધ (ફક્ત સ્ટાફ)", files: "ફાઇલો", noFiles: "કોઈ ફાઇલ નથી",
    deleteDocs: "દસ્તાવેજો કાઢી નાખો", docsDeleted: "દસ્તાવેજો કાઢી નાખ્યા તારીખ", timeline: "ઇતિહાસ",
    confirmDeleteDocs: "આ અરજીના બધા અપલોડ કરેલા દસ્તાવેજો કાઢી નાખવા છે? આ પાછું નહીં આવે.",
    confirmDelete: "કાયમ માટે કાઢી નાખવું છે? આ પાછું નહીં આવે.",
    confirmDeleteCustomer: "આનાથી ગ્રાહક, બધી પૂછપરછ, અરજીઓ અને દસ્તાવેજો કાઢી નાખવામાં આવશે. આગળ વધવું છે?",
    nameEn: "નામ (English)", nameGu: "નામ (ગુજરાતી)", descEn: "વર્ણન (English)", descGu: "વર્ણન (ગુજરાતી)",
    docsList: "દસ્તાવેજો (દરેક લાઇનમાં: English | ગુજરાતી, જરૂરી હોય તો શરૂઆતમાં *)",
    fieldsList: "વધારાના પ્રશ્નો (દરેક લાઇનમાં: English | ગુજરાતી, જરૂરી હોય તો શરૂઆતમાં *)",
    needsPhoto: "ફોટો જોઈએ", needsSign: "સહી જોઈએ", active: "ચાલુ (ગ્રાહકોને દેખાય)", sortOrder: "ક્રમ",
    customerPortal: "ગ્રાહક પોર્ટલ ↗", photoMaker: "પાસપોર્ટ ફોટો ↗", source: "સ્ત્રોત", budget: "બજેટ (₹)", nextFollowup: "આગામી ફોલો-અપ",
    subject: "શું જોઈએ છે? *", newCustomer: "— નવો ગ્રાહક —", customer: "ગ્રાહક", addNote: "નોંધ ઉમેરો",
    callNote: "ગ્રાહકે શું કહ્યું?", whatsapp: "WhatsApp",
    settings: "સેટિંગ્સ", shopPhone: "દુકાનનો ફોન", shopEmail: "દુકાનનો ઇમેઇલ", shopAddress: "દુકાનનું સરનામું", saved: "સચવાયું ✓",
    settingsHint: "ગોપનીયતા સૂચનામાં ડેટા અંગેના પ્રશ્નો અને કાઢી નાખવાની વિનંતી માટે સંપર્ક તરીકે ગ્રાહકોને બતાવવામાં આવે છે.",
    contactUs: "ડેટા અંગેના પ્રશ્નો / કાઢી નાખવા માટે સંપર્ક",
    heroTitle: "સરકારી અને ઓનલાઇન સેવાઓ, હવે સરળ",
    photoTool: "પાસપોર્ટ ફોટો મેકર", photoToolDesc: "પાસપોર્ટ સાઇઝ ફોટો બનાવો અને 4×6 પેપર પર પ્રિન્ટ કરો.", noLogin: "લોગિન જરૂરી નથી", openTool: "ખોલો",
    govForms: "સરકારી ફોર્મ", govFormsDesc: "આધાર, પાન, ચૂંટણી કાર્ડ, રેશનકાર્ડ, RTO અને દાખલાના ફોર્મ ડાઉનલોડ કરો, પ્રિન્ટ કરી હાથથી ભરો.",
    manageForms: "ફોર્મ સંચાલન", addForm: "ફોર્મ ઉમેરો", searchForms: "શોધો: આધાર, પાન, આવક, રેશન…", allForms: "બધા",
    formsHint: "ફોર્મ સરકારી વેબસાઇટ પરથી લીધેલા છે. સરકાર સમયાંતરે ફોર્મ બદલે છે, તેથી કચેરી ફોર્મ ન સ્વીકારે તો ત્યાં પૂછી લો.",
    formsElsewhere: "ફોર્મ યાદીમાં નથી?", formsElsewhereSub: "PF ક્લેમ ફોર્મ અને ફક્ત ઓનલાઇન સેવાઓ નીચેની સરકારી વેબસાઇટ પર છે.",
    formDated: "તારીખ {date}", officialSource: "સરકારી સ્રોત ↗", confirmOffice: "કચેરીની નકલ — વાપરતા પહેલા ખાતરી કરો",
    viewPrint: "જુઓ / પ્રિન્ટ", downloadPdf: "ડાઉનલોડ", formsFailed: "ફોર્મ લોડ થઈ શક્યા નહીં.", tryAgain: "ફરી પ્રયાસ કરો",
    category: "વિભાગ", formMonth: "ફોર્મની તારીખ (મહિનો)", officialLink: "સરકારી લિંક", confirmFlag: "“વાપરતા પહેલા કચેરીમાં ખાતરી કરો” બતાવો",
    markChecked: "આ ચાલુ ફોર્મ છે એવું મેં આજે તપાસ્યું", lastChecked: "છેલ્લે તપાસ્યું", pdfFile: "PDF ફાઇલ (10 MB સુધી)",
    replacePdf: "બદલવા માટે નવી PDF અપલોડ કરો", noPdf: "હજુ PDF નથી", hidden: "છુપાવેલ", openPdf: "હાલની PDF ખોલો",
    jobsTitle: "ગુજરાત નોકરી", jobsDesc: "ગુજરાતની આજની સરકારી, ખાનગી અને વોક-ઇન ઇન્ટરવ્યૂ ભરતી: જગ્યા, ઉંમર, લાયકાત અને છેલ્લી તારીખ.",
    manageJobs: "નોકરી", addJob: "નોકરી ઉમેરો", searchJobs: "શોધો: ક્લાર્ક, પોલીસ, ITI, અમદાવાદ…", allJobs: "બધી",
    job_govt: "સરકારી", job_private: "ખાનગી", job_walkin: "વોક-ઇન ઇન્ટરવ્યૂ", showClosed: "છેલ્લા 30 દિવસમાં પૂરી થયેલી ભરતી પણ બતાવો",
    jobsAsOf: "{date} ના રોજ ચાલુ ભરતી. અરજી કરતા પહેલા સરકારી જાહેરાત વાંચી લો.",
    posts: "જગ્યા", ageLimit: "ઉંમર", years: "વર્ષ", upTo: "{n} સુધી", from: "{n} થી", salary: "પગાર", qualification: "લાયકાત",
    startDate: "શરૂઆતની તારીખ", lastDate: "છેલ્લી તારીખ", interviewDate: "ઇન્ટરવ્યૂ તારીખ", interviewAt: "સમય અને સ્થળ", feeLabel: "ફી", advtNo: "જાહેરાત ક્રમાંક",
    officialNotice: "સરકારી જાહેરાત", applyNow: "અરજી કરો", moreInfo: "વધુ માહિતી",
    dayLeft: "1 દિવસ બાકી", daysLeft: "{n} દિવસ બાકી", lastDayToday: "આજે છેલ્લો દિવસ", noLastDate: "છેલ્લી તારીખ નક્કી નથી", closedOn: "{date} એ પૂરી",
    noJobs: "હાલ બતાવવા માટે ભરતી નથી.", noJobs_govt: "હજુ સરકારી ભરતી ઉમેરી નથી. નીચેની સરકારી વેબસાઇટ જુઓ.",
    noJobs_private: "હજુ ખાનગી નોકરી ઉમેરી નથી. નીચે અનુબંધમ જુઓ.", noJobs_walkin: "હજુ વોક-ઇન ઇન્ટરવ્યૂ ઉમેર્યા નથી. નીચે અનુબંધમ જુઓ.",
    jobsPortals: "સરકારી નોકરીની વેબસાઇટ", jobsPortalsSub: "પૂરી યાદી અને અરજી ફોર્મ આ વેબસાઇટ પર છે.",
    jobKind: "પ્રકાર", jobTitle: "નોકરીનું નામ", jobOrg: "સંસ્થા / કંપની", jobLocation: "સ્થળ", jobPosts: "જગ્યાની સંખ્યા", jobQual: "લાયકાત",
    ageMin: "ઓછામાં ઓછી ઉંમર", ageMax: "વધુમાં વધુ ઉંમર", ageNote: "ઉંમર અંગે નોંધ (કટ-ઓફ તારીખ, છૂટછાટ)", jobFee: "અરજી ફી", jobStart: "શરૂઆતની તારીખ",
    jobEnd: "છેલ્લી તારીખ (વોક-ઇન: ઇન્ટરવ્યૂ તારીખ)", jobInterview: "વોક-ઇન: સમય અને સ્થળ", jobDetails: "અન્ય વિગતો", jobSource: "સરકારી જાહેરાતની લિંક",
    jobApply: "અરજી / માહિતીની લિંક", jobsHintAdmin: "દરરોજ સરકારી જાહેરાત જોઈને નવી ભરતી ઉમેરો. છેલ્લી તારીખ પછી નોકરી જાહેર પેજ પરથી આપોઆપ હટી જશે.",
    closedBadge: "પૂરી",
    cat_aadhaar: "આધાર", cat_pan: "પાન કાર્ડ", cat_voter: "ચૂંટણી કાર્ડ", cat_ration: "રેશનકાર્ડ", cat_cert: "દાખલા અને યોજનાઓ",
    cat_rto: "લાઇસન્સ અને વાહન", cat_passport: "પાસપોર્ટ", cat_other: "અન્ય",
    heroSub: "ફોનથી અરજી કરો, દસ્તાવેજો સુરક્ષિત રીતે અપલોડ કરો અને અરજીની સ્થિતિ જુઓ — લાઇનમાં ઊભા રહેવાની જરૂર નથી.",
    searchServices: "સેવા શોધો — પાન, ફોર્મ, રિપેર…", allServices: "બધી સેવાઓ", noMatch: "કોઈ સેવા મળી નથી.",
    cantFind: "તમારી સેવા મળતી નથી?", cantFindSub: "\"અન્ય / કોઈપણ ઓનલાઇન સેવા\" માં અરજી કરો અને તમને શું જોઈએ છે તે જણાવો.",
    howItWorks: "કેવી રીતે કામ કરે છે",
    how1: "સેવા પસંદ કરો", how1d: "યાદીમાંથી પસંદ કરો, અથવા બીજું કંઈ હોય તો 'અન્ય' પસંદ કરો.",
    how2: "વિગતો ભરો અને અપલોડ કરો", how2d: "ફોટો, સહી અને દસ્તાવેજો — સીધા તમારા ફોનથી.",
    how3: "અરજીની સ્થિતિ જુઓ", how3d: "ટ્રેકિંગ ID મેળવો અને ગમે ત્યારે અપડેટ જુઓ.",
    secureNote: "તમારા દસ્તાવેજો ખાનગી છે — ફક્ત દુકાનનો સ્ટાફ જોઈ શકે છે, અને કામ પૂરું થયા પછી આપમેળે કાઢી નાખવામાં આવે છે.",
    stepDetails: "વિગતો", stepDocuments: "દસ્તાવેજો", stepReview: "ચકાસણી",
    next: "આગળ વધો", prev: "પાછા", stepOf: "પગલું {n} / 3",
    otherDocs: "અન્ય દસ્તાવેજો", addDocument: "બીજો દસ્તાવેજ ઉમેરો", docName: "દસ્તાવેજનું નામ (દા.ત. રેશન કાર્ડ)",
    remove: "દૂર કરો", noDocsNeeded: "આ સેવા માટે કોઈ દસ્તાવેજ જરૂરી નથી. છતાં તમે નીચે કોઈપણ દસ્તાવેજ ઉમેરી શકો છો.",
    optionalPhoto: "ફોટો (વૈકલ્પિક)", optionalSign: "સહી (વૈકલ્પિક)", addSignature: "સહી ઉમેરો",
    reviewTitle: "તમારી વિગતો તપાસો", applyingFor: "અરજી", needHelp: "મદદ જોઈએ છે?", callUs: "અમને કૉલ કરો",
    viewDetails: "વિગતો જુઓ", requiredDocs: "જરૂરી દસ્તાવેજો",
    slip: "પહોંચ", printSlip: "પહોંચ ડાઉનલોડ / પ્રિન્ટ કરો", slipTitle: "અરજીની પહોંચ",
    applicant: "અરજદાર", docsReceived: "મળેલા દસ્તાવેજો", serviceLbl: "સેવા",
    slipNote: "આ પહોંચ સાચવી રાખો. સ્થિતિ જોવા માટે QR કોડ સ્કેન કરો અથવા {url} પર જઈ ટ્રેકિંગ ID અને મોબાઇલ નંબર નાખો.",
    slipFooter: "આ તમારી અરજીની કમ્પ્યુટર દ્વારા બનાવેલી પહોંચ છે. આ ચુકવણીની રસીદ નથી.",
    printedOn: "પ્રિન્ટ તારીખ", slipHint: "પ્રિન્ટ સ્ક્રીન પર ડાઉનલોડ કરવા \"Save as PDF\" પસંદ કરો.",
    stageOverview: "સ્થિતિ પ્રમાણે અરજીઓ", todayNew: "આજે નવી", thisWeek: "છેલ્લા 7 દિવસ", completedMonth: "આ મહિને પૂર્ણ",
    completedToday: "આજે પૂર્ણ", totalRequests: "કુલ અરજીઓ", serviceReport: "સેવા પ્રમાણે રિપોર્ટ", total: "કુલ",
    recentActivity: "તાજેતરની પ્રવૃત્તિ", waUpdate: "WhatsApp અપડેટ", shareWhatsApp: "WhatsApp પર શેર કરો",
    sharePortal: "પોર્ટલ WhatsApp પર શેર કરો", portalLink: "ગ્રાહક પોર્ટલ લિંક", copyLink: "લિંક કૉપી કરો",
    colId: "ટ્રેકિંગ ID", colCustomer: "ગ્રાહક", colService: "સેવા", colStatus: "સ્થિતિ", colDate: "મળી", colUpdated: "સુધારો",
    waAfterSave: "સચવાયું ✓ આ અપડેટ ગ્રાહકને WhatsApp પર મોકલવું છે?", allServicesFilter: "બધી સેવાઓ",
    waMsg: "નમસ્તે {name},\n*રુહી કમ્પ્યુટર* તરફથી અપડેટ 🙏\n\n*સેવા:* {service}\n*ટ્રેકિંગ ID:* {code}\n*સ્થિતિ:* {status}{remark}\n\nસ્થિતિ જુઓ: {track}\nપહોંચ ડાઉનલોડ કરો: {slip}\n\nમદદ માટે કૉલ કરો {phone}.",
    waRemark: "\n*સંદેશ:* {remark}",
    waSelf: "*રુહી કમ્પ્યુટર* માં મારી અરજી\n*સેવા:* {service}\n*ટ્રેકિંગ ID:* {code}\n\nસ્થિતિ જુઓ: {track}\nપહોંચ: {slip}",
    waPortal: "*રુહી કમ્પ્યુટર* પર ઓનલાઇન અરજી કરો — પાન કાર્ડ, ઓનલાઇન ફોર્મ, પ્રિન્ટિંગ, કમ્પ્યુટર રિપેર અને વધુ. English અને ગુજરાતી.\n{url}\n📞 {phone}",
    username: "યુઝરનેમ", team: "ટીમ", addUser: "યુઝર ઉમેરો", role: "ભૂમિકા", roleAdmin: "એડમિન", roleStaff: "સ્ટાફ",
    roleHint: "સ્ટાફ ગ્રાહક માટે અરજી ભરી શકે, સ્થિતિ અને રકમ અપડેટ કરી શકે અને પૂછપરછ સંભાળી શકે. આવક ફક્ત એડમિન જુએ છે, અને સેવાઓ, સેટિંગ્સ, ટીમ બદલી શકે તથા રેકોર્ડ કાઢી શકે.",
    teamHint: "જે લોકો લોગિન કરી શકે છે. માલિક હંમેશા યુઝરનેમ \"admin\" અને મુખ્ય પાસવર્ડથી લોગિન કરી શકે છે.",
    activeUser: "ચાલુ (લોગિન કરી શકે)", inactive: "બંધ", newPassword: "નવો પાસવર્ડ", newPasswordHint: "હાલનો પાસવર્ડ રાખવા ખાલી રાખો.",
    lastLogin: "છેલ્લું લોગિન", neverLoggedIn: "ક્યારેય લોગિન નથી કર્યું", noUsers: "હજી કોઈ ટીમ સભ્ય નથી",
    userDeactivated: "આ યુઝરનું જૂનું કામ છે, તેથી કાઢવાને બદલે બંધ કરવામાં આવ્યા.",
    newRequestShop: "નવી અરજી", createdBy: "ભરનાર", online: "ગ્રાહક (ઓનલાઇન)", internal: "આંતરિક",
    colAmount: "રકમ", amountReceived: "મળેલી રકમ (₹)", amountHint: "ગ્રાહક પૈસા આપે ત્યારે લખો.", recordedBy: "લખનાર",
    income: "આવક", incomeHint: "ફક્ત એડમિન જોઈ શકે", incomeToday: "આજે", incomeYesterday: "ગઈકાલે", income7: "છેલ્લા 7 દિવસ", incomeMonth: "આ મહિને",
    incomeByStaff: "કોણે લીધા", incomeByDay: "દિવસ પ્રમાણે", incomeByService: "સેવા પ્રમાણે (આ મહિને)", entries: "એન્ટ્રી", today: "આજે", thisMonth: "આ મહિને",
    staffMode: "દુકાન મોડ", staffModeText: "{name} તરીકે લોગિન. તમે ગ્રાહક માટે આ અરજી ભરી રહ્યા છો.", backToAdmin: "એડમિન પર પાછા",
    attendance: "હાજરી", clockIn: "ક્લોક ઇન", clockOut: "ક્લોક આઉટ", clockedInSince: "{time} થી હાજર", notClockedIn: "હજી ક્લોક ઇન નથી કર્યું",
    todayWorked: "આજે કામ", gettingLocation: "લોકેશન મેળવી રહ્યા છીએ…", locDenied: "લોકેશનની પરવાનગી બંધ છે. બ્રાઉઝર સેટિંગ્સમાં આ સાઇટ માટે લોકેશન ચાલુ કરી ફરી પ્રયાસ કરો.",
    locFailed: "તમારું લોકેશન મળ્યું નહીં. GPS / લોકેશન ચાલુ કરી ફરી પ્રયાસ કરો.", atShop: "દુકાન પર", away: "દૂર", stillIn: "હજી હાજર",
    hours: "કલાક", attDay: "દિવસ", attMonth: "મહિનો", allStaff: "બધો સ્ટાફ", monthSummary: "મહિનાનો સારાંશ", daysPresent: "હાજર દિવસ",
    avgPerDay: "સરેરાશ / દિવસ", awayEntries: "દુકાનથી દૂર", attEditHint: "કોઈ ક્લોક આઉટ કરવાનું ભૂલી ગયું હોય તો સમય સુધારો. સમય IST માં છે.",
    attNoteHint: "ફેરફારનું કારણ (વૈકલ્પિક)", shopLocation: "દુકાનનું લોકેશન (હાજરી માટે)",
    shopLocationHint: "દુકાનની અંદર ઊભા રહીને \"મારું હાલનું લોકેશન\" દબાવો. આ અંતરથી દૂરથી થયેલ ક્લોક ઇન પર નિશાન લાગશે.",
    shopRadius: "માન્ય અંતર (મીટર)", useMyLocation: "મારું હાલનું લોકેશન", staffLogin: "સ્ટાફ લોગિન", myDashboard: "ડેશબોર્ડ",
  },
};

let LANG = "en";
try { LANG = localStorage.getItem("lang") || (navigator.language?.startsWith("gu") ? "gu" : "en"); } catch {}
if (!I18N[LANG]) LANG = "en";

// Translate in a specific language (e.g. the customer's language for WhatsApp messages)
function tl(lang, key, vars = {}) {
  let s = (I18N[lang] || I18N.en)[key] ?? I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll("{" + k + "}", v ?? "");
  return s;
}
function t(key, vars = {}) {
  let s = I18N[LANG][key] ?? I18N.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll("{" + k + "}", v);
  return s;
}
// Pick the right-language value from an object with *_en / *_gu fields or {en, gu}
function L(obj, base) {
  if (!obj) return "";
  if (base) return (LANG === "gu" && obj[base + "_gu"]) || obj[base + "_en"] || "";
  return (LANG === "gu" && obj.gu) || obj.en || "";
}
function setLang(l, rerender) {
  LANG = l;
  try { localStorage.setItem("lang", l); } catch {}
  document.documentElement.lang = l;
  applyI18n();
  rerender && rerender();
}
function applyI18n() {
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
  document.querySelectorAll(".lang-switch button").forEach((b) => b.classList.toggle("active", b.dataset.lang === LANG));
}
function langSwitchHTML() {
  return `<div class="lang-switch" role="group" aria-label="Language">
    <button type="button" data-lang="en">English</button><button type="button" data-lang="gu">ગુજરાતી</button></div>`;
}
function bindLangSwitch(rerender) {
  document.querySelectorAll(".lang-switch button").forEach((b) => (b.onclick = () => setLang(b.dataset.lang, rerender)));
  document.documentElement.lang = LANG;
  applyI18n();
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const fmtDate = (d) => d ? new Date(d.length === 10 ? d : d.replace(" ", "T") + "Z")
  .toLocaleDateString(LANG === "gu" ? "gu-IN" : "en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
const fmtDateTime = (d) => d ? new Date(d.replace(" ", "T") + "Z")
  .toLocaleString(LANG === "gu" ? "gu-IN" : "en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
