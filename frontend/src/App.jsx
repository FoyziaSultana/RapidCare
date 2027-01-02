
import Navbar from "./components/Navbar";


import { Routes, Route } from 'react-router-dom'
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Home from "./pages/Home";
import HospitalRegistration from "./pages/HospitalRegistration";
import Dashboard from "./pages/DashBoard";
import DashboardMainContent from "./components/DashboardComponent/dashboardMainContent";
import ProtectedRoute from "./components/protectedRoute";
import AdminGetAllHospitals from "./pages/adminGetAllHospital"
import Bed from "./components/DashboardComponent/hospitalBed";
import AddBed from "./components/DashboardComponent/addBed";
import EditBed from "./components/DashboardComponent/editBed";
import GetAllMedicalResource from "./components/DashboardComponent/getAllMedicalResource";
import AddMedicalResource from "./components/DashboardComponent/addMedicalResource";
import EditMedicalResource from "./components/DashboardComponent/editMedicalResource";
import AdminAmbulance from "./components/DashboardComponent/ambulanceManagement";
import AddAmbulance from "./components/DashboardComponent/addAmbulance";
import EditAmbulance from "./components/DashboardComponent/editAmbulance";
import BloodManagement from "./components/DashboardComponent/bloodManagement";
import AddBlood from "./components/DashboardComponent/addBlood";
import EditBlood from "./components/DashboardComponent/editBlood";
import FindHospitals from "./pages/findHospital_UI";
import BloodBank from "./pages/bloodBank_UI";
import AmbulanceView from "./pages/ambulance_UI";
import About from "./pages/about_UI";
import HospitalDetails from "./pages/hospitalDetails_UI";
import Doctor from "./components/DashboardComponent/doctorManagement";
import AddDoctor from "./components/DashboardComponent/addDoctor";
import EditDoctor from "./components/DashboardComponent/editDoctor";
import NearbyHospitals from "./pages/nearbyHospitals";
import CommonSearch from "./pages/search&filter";
import MyBookings from "./pages/myBooking";
import PaymentResult from "./pages/paymentResult";
import OfflineBooking from "./components/DashboardComponent/offlineBooking";
import HospitalBookingManagement from "./components/DashboardComponent/hospitalBookingManagement";
import Footer from "./components/footer";


function App() {
  return (
    <div className="App">
      <Navbar />
      <div className="pt-[80px]">

        <Routes>

          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/hospitalRegister" element={<HospitalRegistration />} />
          <Route path="/find-hospitals" element={<FindHospitals />} />
          <Route path="/blood-banks" element={<BloodBank />} />
          <Route path="/ambulances" element={<AmbulanceView />} />
          <Route path="/about" element={<About />} />
          <Route path="/hospital/:hospitalId" element={<HospitalDetails />} />
          <Route path="/nearby-hospitals" element={<NearbyHospitals />} />
          <Route path="/common-search" element={<CommonSearch />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/payment-result" element={<PaymentResult />} />

          <Route path="/dashboard" element={<ProtectedRoute> <Dashboard /> </ProtectedRoute>}>
            <Route index element={<DashboardMainContent />} />
            <Route path="hospitals" element={<AdminGetAllHospitals />} />
            <Route path="beds" element={<Bed />} />
            <Route path="beds/add" element={<AddBed />} />
            <Route path="beds/edit/:bedId" element={<EditBed />} />
            <Route path="medicalResource" element={<GetAllMedicalResource />} />
            <Route path="medicalResource/add" element={<AddMedicalResource />} />
            <Route path="medicalResource/edit/:medicalResourceId" element={<EditMedicalResource />} />
            <Route path="ambulances" element={<AdminAmbulance/>} />
            <Route path="ambulances/add" element={<AddAmbulance/>} />
            <Route path="ambulances/update/:ambulanceId" element={<EditAmbulance/>} />
            <Route path="bloods" element={<BloodManagement/>} />
            <Route path="bloods/add" element={<AddBlood/>} />
            <Route path="bloods/update/:bloodId" element={<EditBlood/>} />
            <Route path="doctors" element={<Doctor />} />
            <Route path="doctors/add" element={<AddDoctor/>} />
            <Route path="doctors/update/:doctorId" element={<EditDoctor/>} />
            <Route path="offline-booking" element={<OfflineBooking />} />
            <Route path="hospital-bookings" element={<HospitalBookingManagement />} />

          </Route>

        </Routes>

      </div>
<Footer />

    </div>
  );
}

export default App;

