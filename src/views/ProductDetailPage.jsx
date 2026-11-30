import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import Head from "next/head";
import { useProductsContext } from "../context/ProductsContext";
import ProductCard from "../components/ProductCard";
import { BadgeCheck, Truck, LockKeyhole, ShieldCheck, Headphones, Package } from "lucide-react";
import { getCanonicalUrl } from "../lib/site";
import { trackViewContent, trackAddToCart, trackWhatsAppClick } from "../lib/analytics";

function ProductDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const { addToCart } = useProductsContext();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [recentProducts, setRecentProducts] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showPriceConfirmation, setShowPriceConfirmation] = useState(false);

  const qtyRef = useRef(null);

  const trustItems = [
  {image: "/secure.png", label: "Secure Payments"},
  {image:"/genuine.png", label: "Genuine Products"},
  {image:"/delivery.png", label: "Fast Delivery"},
  {image:"/warranty.png", label: "Warranty Support"},
  {image:"/customer-services.png", label: "24/7 Customer Service"},
  ];

  useEffect(() => {
    if (!router.isReady || !id) return;

    setLoading(true);
    setProduct(null);
    setQuantity(1);
    setAdded(false);
    setSelectedImage(0);

    async function fetchProduct() {
      try {
        const response = await fetch(`/api/products/${id}`, {
          cache: 'no-store'
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.message || `HTTP ${response.status}: Product not found`);
        }
        
        const foundProduct = await response.json();
        
        if (!foundProduct || !foundProduct.id) {
          throw new Error("Invalid product data received");
        }
        
        setProduct(foundProduct);

        // Track view content
        trackViewContent(foundProduct);

        // Add to recent products
        setRecentProducts(prev => {
          const filtered = prev.filter(p => p.id !== foundProduct.id);
          return [foundProduct, ...filtered].slice(0, 6);
        });
        
        // Set default option if available
        if (foundProduct.options && foundProduct.options.length > 0) {
          setSelectedOption(foundProduct.options[0]);
        }
        
      } catch (error) {
        console.error("Error fetching product:", error);
        setProduct(null);
      } finally {
        setLoading(false);
      }
    }

    fetchProduct();
  }, [router.isReady, id]);

  // Load recent products from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('recentProducts');
    if (saved) {
      try {
        setRecentProducts(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse recent products', e);
      }
    }
  }, []);

  // Save recent products to localStorage when they change
  useEffect(() => {
    if (recentProducts.length > 0) {
      localStorage.setItem('recentProducts', JSON.stringify(recentProducts));
    }
  }, [recentProducts]);

  useEffect(() => {
    if (product && qtyRef.current) {
      qtyRef.current.focus();
    }
  }, [product]);

  // Fetch related products
  useEffect(() => {
    if (!product) return;

    async function fetchRelatedProducts() {
      setRelatedLoading(true);
      try {
        let related = [];

        // First try to get products from same category
        const categoryRes = await fetch(`/api/products?category=${encodeURIComponent(product.category)}&limit=8`);
        if (categoryRes.ok) {
          const categoryData = await categoryRes.json();
          const categoryProducts = (categoryData.products || []).filter(p => p.id !== product.id);
          related = categoryProducts.slice(0, 4);
        }

        // If we need more products, fetch from same brand
        if (related.length < 4 && product.brand) {
          const brandRes = await fetch(`/api/products?brand=${encodeURIComponent(product.brand)}&limit=8`);
          if (brandRes.ok) {
            const brandData = await brandRes.json();
            const brandProducts = (brandData.products || [])
              .filter(p => p.id !== product.id && !related.some(r => r.id === p.id));
            related = [...related, ...brandProducts].slice(0, 4);
          }
        }

        setRelatedProducts(related);
      } catch (error) {
        console.error("Error fetching related products:", error);
        setRelatedProducts([]);
      } finally {
        setRelatedLoading(false);
      }
    }

    fetchRelatedProducts();
  }, [product]);

  function handleAddToCart() {
    const productToAdd = selectedOption ? { ...product, selectedOption, price: selectedOption.price } : product;
    for (let i = 0; i < quantity; i++) addToCart(productToAdd);
    trackAddToCart(productToAdd, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  function handleBuyNow() {
    // Check purchasing method
    if (product.purchasingMethod === "price_confirmation") {
      setShowPriceConfirmation(true);
    } else {
      // Direct checkout - proceed to checkout page
      router.push("/checkout");
    }
  }

  function handleConfirmPriceOnWhatsApp() {
    const productUrl = typeof window !== "undefined" ? window.location.href : "";
    const message = `Hi Uptora Electronics! I'm interested in confirming the price and availability for:\n\nProduct: ${product.name}\n${product.brand ? `Brand: ${product.brand}\n` : ""}${product.category ? `Category: ${product.category}\n` : ""}Displayed Price: ₦${product.price.toLocaleString()}\n\nProduct Link: ${productUrl}\n\nCould you please confirm the current price and availability?`;
    const whatsappUrl = `https://wa.me/2349024988998?text=${encodeURIComponent(message)}`;
    
    // Track WhatsApp click
    trackWhatsAppClick(product);
    
    window.open(whatsappUrl, "_blank");
    setShowPriceConfirmation(false);
  }

  function renderStars(r) {
    return "★".repeat(Math.floor(r)) + (r % 1 >= 0.5 ? "½" : "") + "☆".repeat(5 - Math.ceil(r));
  }

  function handleBack() {
    const category = typeof router.query.category === "string" && router.query.category
      ? router.query.category
      : product?.category;

    if (category) {
      router.push({ pathname: "/products", query: { category } });
      return;
    }

    router.push("/products");
  }

  if (!router.isReady || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-brand-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-gray-500">Loading product...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-5xl">😕</p>
        <h2 className="text-xl font-bold text-gray-800">Product not found</h2>
        <p className="text-gray-500 text-sm">No product with ID "{id}" exists.</p>
        <Link href="/products" className="px-5 py-2.5 bg-brand-500 text-white rounded-xl font-semibold text-sm hover:bg-brand-600 transition-colors">
          ← Back to Products
        </Link>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>{product.name} — Uptora Electronics</title>
        <meta name="description" content={product.description?.slice(0, 155)} />
        <meta property="og:title" content={`${product.name} — Uptora Electronics`} />
        <meta property="og:description" content={product.description?.slice(0, 155)} />
        <meta property="og:url" content={getCanonicalUrl(`/product/${product.id}`)} />
        <meta property="og:image" content={product.image} />
        <meta property="og:type" content="product" />
        <link rel="canonical"
   href={getCanonicalUrl(`/product/${product.id}`)}
/>
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          "name": product.name,
          "image": product.image,
          "description": product.description,
          "brand": { "@type": "Brand", "name": product.brand || "Uptora Electronics" },
          "offers": {
            "@type": "Offer",
            "priceCurrency": "NGN",
            "price": product.price,
            "availability": product.inStock 
              ? "https://schema.org/InStock" 
              : "https://schema.org/OutOfStock",
            "seller": { "@type": "Organization", "name": "Uptora Electronics" }
          }
        })}</script>
      </Head>
      <div className="min-h-screen bg-gray-50 transition-colors">
      <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10">

        {/* Back button */}
        <button
          onClick={handleBack}
          className="flex items-center gap-1.5 text-xs sm:text-sm text-gray-500 hover:text-brand-500 transition-colors mb-6 sm:mb-8 group"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> Back
        </button>

        {/* Product card */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
          <div className="grid md:grid-cols-2">

            {/* Image Gallery */}
            <div className="flex flex-col">
              <div className="aspect-square bg-gray-50 overflow-hidden">
                <img
                  src={product.images ? product.images[selectedImage] : product.image}
                  alt={product.name}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                />
              </div>
              
              {/* Thumbnail Gallery */}
              {product.images && product.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto p-4 bg-gray-50">
                  {product.images.map((img, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImage(index)}
                      className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition ${
                        selectedImage === index ? 'border-brand-500' : 'border-white'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.name} ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Details */}
            <div className="p-5 sm:p-8 flex flex-col gap-4 sm:gap-5">
              <div>
                <span className="text-xs font-bold text-brand-500 uppercase tracking-widest">
                  {product.category}
                </span>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mt-1 leading-tight flex items-center gap-2">
                  <Package className="w-6 h-6 text-brand-500" />
                  {product.name}
                </h1>
              </div>

             

              <p className="text-gray-600 text-sm leading-relaxed">
                {product.description}
              </p>

              <p className="text-2xl sm:text-3xl font-bold text-brand-500">
                ₦{(selectedOption ? selectedOption.price : product.price).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>

              {product.options && product.options.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Select Option:</label>
                  <div className="flex flex-wrap gap-2">
                    {product.options.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedOption(option)}
                        className={`px-4 py-2 rounded-md border-2 text-sm font-medium transition ${
                          selectedOption === option
                            ? "border-brand-500 bg-brand-50 text-brand-700"
                            : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                        }`}
                      >
                        {option.name} - ₦{option.price.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {product.inStock ? (
                <div className="space-y-3 sm:space-y-4">
                  {/* Qty — useRef attached here */}
                  <div className="flex items-center gap-3">
                    <label className="text-sm font-semibold text-gray-700">Qty:</label>
                    <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                      <button
                        onClick={() => setQuantity(q => Math.max(1, q - 1))}
                        className="px-3 py-2 bg-gray-50 text-gray-600 hover:bg-gray-100 text-sm font-bold transition-colors"
                      >−</button>
                      <input
                        ref={qtyRef}
                        type="number"
                        min="1" max="10"
                        value={quantity}
                        onChange={(e) => setQuantity(Math.max(0, Math.min(10, Number(e.target.value))))}
                        className="w-12 text-center py-2 bg-white text-gray-900 text-sm font-semibold focus:outline-none border-x border-gray-200"
                      />
                      <button
                        onClick={() => setQuantity(q => Math.min(12, q + 1))}
                        className="px-3 py-2 bg-gray-50 text-gray-600 hover:bg-gray-100 text-sm font-bold transition-colors"
                      >+</button>
                    </div>
                  </div>

                  <button
                    onClick={handleAddToCart}
                    className={`w-full py-3 sm:py-3.5 rounded-xl font-bold text-sm sm:text-base transition-all active:scale-95 ${
                      added
                        ? "bg-green-500 text-white"
                        : "bg-brand-500 hover:bg-brand-600 text-white"
                    }`}
                  >
                    {added ? `✓ ${quantity} item${quantity > 1 ? "s" : ""} added!` : `Add ${quantity > 1 ? quantity + "× " : ""}to Cart`}
                  </button>

                  <button
                    onClick={handleBuyNow}
                    className="block w-full text-center py-3 sm:py-3.5 rounded-xl font-bold text-sm sm:text-base border-2 border-brand-500 text-brand-500 hover:bg-brand-50 transition-colors"
                  >
                    Buy Now →
                  </button>
                </div>
              ) : (
                <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm font-medium border border-red-200">
                  ⚠ This product is currently out of stock.
                </div>
              )}

              {/* Stock badge */}
              <div className="flex items-center gap-2 pt-2">
                <span className={`w-2 h-2 rounded-full ${product.inStock ? "bg-green-400" : "bg-red-400"}`} />
                <span className="text-xs text-gray-400">
                  {product.inStock ? "In stock — ready to ship" : "Currently unavailable"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Trust Section */}
        <section className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-5">
          {trustItems.map((trust, index) => (
            <div key={index} className="flex flex-col items-center justify-center gap-2 rounded-lg">
              <img src={trust.image} alt={trust.label} className="w-full h-full object-contain" />
              <span className="text-xs text-gray-600 text-center">{trust.label}</span>
             </div>
          ))}
        </section>

        {/* Recent Products Section */}
        {recentProducts.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Recently Viewed</h2>
            <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
              {recentProducts.map((recentProduct) => (
                <div key={recentProduct.id} className="relative flex-shrink-0 w-48 sm:w-56">
                  <ProductCard
                    product={recentProduct}
                    onAddToCart={handleAddToCart}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Products Section */}
        {relatedLoading ? (
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">You May Also Like</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-col gap-3 p-3 sm:p-4 border border-gray-200 rounded-lg bg-white">
                  <div className="aspect-[4/3] bg-gray-200 rounded-lg animate-pulse" />
                  <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4" />
                  <div className="mt-auto pt-3">
                    <div className="h-8 bg-gray-200 rounded animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : relatedProducts.length > 0 ? (
          <section className="mt-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">You May Also Like</h2>
            <div className="flex gap-4 overflow-x-auto pb-4 sm:grid sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 lg:overflow-visible">
              {relatedProducts.map((relatedProduct) => (
                <div key={relatedProduct.id} className="relative flex-shrink-0 w-48 sm:w-auto">
                  <ProductCard
                    product={relatedProduct}
                    onAddToCart={handleAddToCart}
                  />
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Price Confirmation Modal */}
        {showPriceConfirmation && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Confirm Current Price</h3>
              <p className="text-gray-600 text-sm mb-6 leading-relaxed">
                Product prices and availability may change due to supplier updates.
                To ensure you receive the correct price, please confirm the latest price and availability with our team on WhatsApp before making payment.
                Your purchase is not yet confirmed.
              </p>
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleConfirmPriceOnWhatsApp}
                  className="w-full py-3 rounded-xl font-bold text-sm bg-green-500 hover:bg-green-600 text-white transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.737-1.758-.737M5.518 13.659c.257.659.696 1.139 1.08 1.865 1.403l.496.254c.263.133.578.352.637.653a6.003 6.003 0 0 1 1.462 1.757c.293.353.566.785.785 1.267a6.004 6.004 0 0 1 1.316 1.89c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.626 1.915c.38.29.69.736.685 1.08.986a6.004 6.004 0 0 1 1.89 1.86c.396.29.85.685 1.381.986a6.004 6.004 0 0 1 2.128.807c.493.31 1.08.632 1.763.995.933a6.004 6.004 0 0 1 2.325.986c.346.31.741.583 1.175.995.933a6.004 6.004 0 0 1 2.5.0.995c.493.31.995.685 1.763.995.933a6.004 6.004 0 0 1 2.672.807c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.293.353.676.785 1.126.986a6.004 6.004 0 0 1 1.86 1.89c.396.29.69.685.986 1.267a6.004 6.004 0 0 1 1.403 1.316c.149.653.352 1.52.637 1.758 1.462c.659.297 1.139.696 1.08 1.865a6.004 6.004 0 0 1 .757 1.758c.293.149.737.737 1.38 1.08 1.267a6.004 6.004 0 0 1 1.403 1.626c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.89 1.86c.396.29.69.685.986 1.267a6.004 6.004 0 0 1 1.86 1.89c.396.29.69.685.986 1.38a6.004 6.004 0 0 1 1.915 1.626c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.626 1.915c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.316 1.89c.396.29.69.685.986 1.267a6.004 6.004 0 0 1 1.89 1.86c.38.29.69.685.986 1.267a6.004 6.004 0 0 1 1.986.995a6.004 6.004 0 0 1 1.86 1.915c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.89 1.86c.396.29.69.685.986 1.267a6.004 6.004 0 0 1 1.86 1.89c.396.29.69.685.986 1.38a6.004 6.004 0 0 1 1.915 1.89c.38.29.69.685.986 1.267a6.004 6.004 0 0 1 1.986.995a6.004 6.004 0 0 1 1.626 1.915c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.293.353.676.785 1.126.986a6.004 6.004 0 0 1 1.758 1.462c.659.297 1.139.696 1.08 1.865a6.004 6.004 0 0 1 .737 1.758c.293.149.737.737 1.38 1.08 1.267a6.004 6.004 0 0 1 1.267 1.403c.352.363.676.785 1.38 1.08a6.004 6.004 0 0 1 1.403 1.316c.352.363.583.854.785 1.38a6.004 6.004 0 0 1 1.626 1.915c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.89 1.86c.396.29.69.685.986 1.267a6.004 6.004 0 0 1 1.89 1.86c.396.29.69.685.986 1.267a6.004 6.004 0 0 1 1.86 1.89c.396.29.69.685.986 1.38a6.004 6.004 0 0 1 1.915 1.89c.38.29.69.685.986 1.267a6.004 6.004 0 0 1 1.986.995a6.004 6.004 0 0 1 1.626 1.915c.31.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626c.32.363.583.854.785 1.38a6.004 6.004 0 0 1 1.915 1.626zM12 2.25C6.477 2.25 2 6.477 2 12s4.477 9.75 10 9.75 10-4.477 0-10-4.477-10-10S17.523 2.25 12 2.25z"/>
                  </svg>
                  Confirm Price on WhatsApp
                </button>
               <button
                  onClick={() => {
                  setShowPriceConfirmation(false);
                 router.push("/checkout");
               }}
               className="w-full py-3 rounded-xl font-bold text-sm border-2 border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors"
               >
            Proceed to Checkout
            </button>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
    </>
  );
}

export default ProductDetailPage;