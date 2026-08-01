import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import Home from "@/pages/Home";
import Shop from "@/pages/Shop";
import ProductDetail from "@/pages/ProductDetail";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import CheckoutSuccess from "@/pages/CheckoutSuccess";
import TrackOrder from "@/pages/TrackOrder";
import Learn from "@/pages/Learn";
import LearnCategory from "@/pages/LearnCategory";
import Article from "@/pages/Article";
import { FloraList, FloraDetail } from "@/pages/Flora";
import { BeesList, BeeDetail } from "@/pages/Bees";
import Myths from "@/pages/Myths";
import { TraceLanding, TraceDetail } from "@/pages/Trace";
import { Login, Register, ForgotPassword } from "@/pages/Auth";
import Account from "@/pages/Account";
import Search from "@/pages/Search";
import { OurStory, Sustainability, Vision, Contact, FAQ, StaticPage, NotFound } from "@/pages/Static";
import AdminApp from "@/pages/admin/AdminApp";

function App() {
    return (
        <AuthProvider>
            <CartProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/admin/*" element={<AdminApp />} />
                        <Route element={<Layout />}>
                            <Route index element={<Home />} />
                            <Route path="shop" element={<Shop />} />
                            <Route path="honey/:slug" element={<ProductDetail />} />

                            <Route path="cart" element={<Cart />} />
                            <Route path="checkout" element={<Checkout />} />
                            <Route path="checkout/success/:orderNumber" element={<CheckoutSuccess />} />
                            <Route path="track-order" element={<TrackOrder />} />

                            <Route path="learn" element={<Learn />} />
                            <Route path="learn/flora" element={<FloraList />} />
                            <Route path="learn/flora/:slug" element={<FloraDetail />} />
                            <Route path="learn/bees" element={<BeesList />} />
                            <Route path="learn/bees/:slug" element={<BeeDetail />} />
                            <Route path="learn/myths" element={<Myths />} />
                            <Route path="learn/:category" element={<LearnCategory />} />
                            <Route path="learn/:category/:slug" element={<Article />} />

                            <Route path="trace" element={<TraceLanding />} />
                            <Route path="trace/:code" element={<TraceDetail />} />

                            <Route path="our-story" element={<OurStory />} />
                            <Route path="sustainability" element={<Sustainability />} />
                            <Route path="vision" element={<Vision />} />
                            <Route path="contact" element={<Contact />} />
                            <Route path="faq" element={<FAQ />} />
                            <Route path="privacy" element={<StaticPage title="Privacy Policy" />} />
                            <Route path="terms" element={<StaticPage title="Terms & Conditions" />} />
                            <Route path="shipping-policy" element={<StaticPage title="Shipping Policy" />} />
                            <Route path="returns" element={<StaticPage title="Return & Refund Policy" />} />

                            <Route path="login" element={<Login />} />
                            <Route path="register" element={<Register />} />
                            <Route path="forgot-password" element={<ForgotPassword />} />
                            <Route path="account" element={<Account />} />

                            <Route path="search" element={<Search />} />
                            <Route path="*" element={<NotFound />} />
                        </Route>
                    </Routes>
                </BrowserRouter>
            </CartProvider>
        </AuthProvider>
    );
}

export default App;
