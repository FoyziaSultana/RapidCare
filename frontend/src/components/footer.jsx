
import { Cross, MapPin, Phone, Mail, Globe } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import "./footer.css";

function Footer() {
    const location = useLocation();

    const isActive = (path) => location.pathname === path;

    const linkClass = (path) =>
        `footer-link ${isActive(path) ? "active" : ""}`;

    return (
        <footer className="rapidcare-footer">

            <div className="footer-container">

                <div className="footer-main">

                    <div className="footer-about">

                        <Link to="/" className="footer-logo">

                            <div className="footer-logo-icon">
                                <Cross size={20} strokeWidth={3} />
                            </div>

                            <h1 className="footer-logo-text">
                                Rapid<span>Care</span>
                            </h1>

                        </Link>

                        <p>
                            Your health, our priority. RapidCare helps you find
                            hospitals, emergency services, blood banks and
                            healthcare resources easily.
                        </p>

                    </div>


                    <div className="footer-links">

                        <h3>Quick Links</h3>

                        <Link to="/" className={linkClass("/")}>Home</Link>
                        <Link to="/find-hospitals" className={linkClass("/find-hospitals")}>Find Hospitals</Link>
                        <Link to="/blood-banks" className={linkClass("/blood-banks")}>Blood Bank</Link>
                        <Link to="/ambulances" className={linkClass("/ambulances")}>Ambulance</Link>

                    </div>


                    <div className="footer-links">

                        <h3>Explore RapidCare</h3>

                        <Link to="/nearby-hospitals" className={linkClass("/nearby-hospitals")}>Nearby Hospitals</Link>
                        <Link to="/common-search" className={linkClass("/common-search")}>Search Healthcare</Link>
                        <Link to="/my-bookings" className={linkClass("/my-bookings")}>My Bookings</Link>

                    </div>


                    <div className="footer-contact">

                        <h3>Contact Us</h3>

                        <div>
                            <MapPin size={19} />
                            <span>Bangladesh</span>
                        </div>

                        <div>
                            <Phone size={19} />
                            <span>Contact support</span>
                        </div>

                        <div>
                            <Mail size={19} />
                            <span>support@rapidcare.com</span>
                        </div>

                    </div>

                </div>


                <div className="footer-bottom">
                    <p>© 2027 RapidCare. All rights reserved.</p>
                </div>

            </div>

        </footer>
    );
}

export default Footer;
