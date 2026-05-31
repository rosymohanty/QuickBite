// src/customer/components/FoodCard.jsx
import { useState, useEffect } from "react";
import { FaPlus, FaMinus, FaLeaf, FaDrumstickBite, FaSpinner } from "react-icons/fa";
import API from "../../services/axios";

function FoodCard({ item, setCart, cart = [] }) {
  const [loading, setLoading] = useState(false);
  const [localQty, setLocalQty] = useState(0);
  const [imageError, setImageError] = useState(false);

  // Get current qty from cart (props)
  const cartItem = cart.find((i) => i.menuItem?._id === item._id || i.id === item.id);
  const qty = cartItem ? (cartItem.quantity || cartItem.qty) : 0;

  // Sync local quantity with props cart
  useEffect(() => {
    setLocalQty(qty);
  }, [qty]);

  // Add to cart API call
  const addToCart = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("Please login to add items to cart");
      window.location.href = "/login";
      return;
    }

    setLoading(true);
    try {
      const response = await API.post("/customer/me/cart/items", {
        menuItem: item._id || item.id,
        quantity: 1,
        customization: {}
      });

      if (response.data.success) {
        setCart((prev) => {
          const exists = prev.find((i) => (i.menuItem?._id || i.id) === (item._id || item.id));
          return exists
            ? prev.map((i) => 
                (i.menuItem?._id || i.id) === (item._id || item.id) 
                  ? { ...i, quantity: (i.quantity || i.qty) + 1 }
                  : i
              )
            : [...prev, { 
                ...item, 
                menuItem: item,
                quantity: 1,
                _id: response.data.data?.items?.[response.data.data.items.length - 1]?._id 
              }];
        });
      }
    } catch (error) {
      console.error("Add to cart error:", error);
      alert(error.response?.data?.message || "Failed to add item to cart");
    } finally {
      setLoading(false);
    }
  };

  // Remove from cart API call
  const removeFromCart = async () => {
    setLoading(true);
    try {
      const cartItemId = cart.find((i) => (i.menuItem?._id || i.id) === (item._id || item.id))?._id;
      
      if (localQty === 1 && cartItemId) {
        await API.delete(`/customer/me/cart/items/${cartItemId}`);
        setCart((prev) => prev.filter((i) => (i.menuItem?._id || i.id) !== (item._id || item.id)));
      } else if (cartItemId) {
        await API.put(`/customer/me/cart/items/${cartItemId}`, { quantity: localQty - 1 });
        setCart((prev) =>
          prev.map((i) =>
            (i.menuItem?._id || i.id) === (item._id || item.id)
              ? { ...i, quantity: (i.quantity || i.qty) - 1 }
              : i
          )
        );
      }
    } catch (error) {
      console.error("Remove from cart error:", error);
      alert(error.response?.data?.message || "Failed to update cart");
    } finally {
      setLoading(false);
    }
  };

  // ✅ ONLY use vendor-uploaded image - NO fallback food images
  const getImageUrl = () => {
    if (item.image && !imageError) {
      return item.image;
    }
    return null;
  };

  const isVeg = item.isveg === true || item.isveg === "true" || item.type === "veg";

  return (
    <div className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 border border-gray-100 overflow-hidden flex flex-col sm:flex-row group">
      {/* IMAGE SECTION - No default food images */}
      <div className="relative sm:w-32 sm:shrink-0 h-36 sm:h-auto overflow-hidden bg-gray-100">
        {getImageUrl() ? (
          <img
            src={getImageUrl()}
            alt={item.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImageError(true)}
          />
        ) : (
          // ✅ Simple emoji placeholder - NO default food image
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-4xl">
            🍽️
          </div>
        )}
        
        {/* VEG/NON-VEG INDICATOR */}
        <span
          className={`absolute top-2 left-2 w-4 h-4 rounded-sm border-2 bg-white flex items-center justify-center ${isVeg ? "border-green-600" : "border-red-600"}`}
        >
          <span className={`w-2 h-2 rounded-full ${isVeg ? "bg-green-600" : "bg-red-600"}`} />
        </span>
      </div>

      {/* INFO */}
      <div className="flex-1 p-3 sm:p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm sm:text-base text-gray-800">{item.name}</h3>
              {item.category && (
                <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full mt-1 inline-block">
                  {typeof item.category === 'object' ? item.category.name : item.category}
                </span>
              )}
            </div>
            <p className="text-orange-500 font-extrabold text-sm sm:text-base shrink-0">₹{item.price}</p>
          </div>

          {/* DIET TAG */}
          <div className={`flex items-center gap-1 mt-1.5 text-[10px] font-semibold ${isVeg ? "text-green-600" : "text-red-500"}`}>
            {isVeg ? <FaLeaf className="text-[9px]" /> : <FaDrumstickBite className="text-[9px]" />}
            {isVeg ? "Veg" : "Non-Veg"}
          </div>
        </div>

        {/* ADD / QTY CONTROL */}
        <div className="flex justify-end mt-3">
          {loading ? (
            <div className="flex items-center gap-1.5 bg-gray-400 text-white text-xs font-bold px-4 py-2 rounded-xl">
              <FaSpinner className="animate-spin text-xs" />
              ...
            </div>
          ) : localQty === 0 ? (
            <button
              onClick={addToCart}
              className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow hover:shadow-md"
            >
              <FaPlus className="text-[10px]" /> Add
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-orange-500 rounded-xl overflow-hidden shadow">
              <button 
                onClick={removeFromCart} 
                disabled={loading}
                className="text-white px-3 py-2 hover:bg-orange-600 transition disabled:opacity-50"
              >
                <FaMinus className="text-[10px]" />
              </button>
              <span className="text-white font-bold text-sm w-5 text-center">{localQty}</span>
              <button 
                onClick={addToCart} 
                disabled={loading}
                className="text-white px-3 py-2 hover:bg-orange-600 transition disabled:opacity-50"
              >
                <FaPlus className="text-[10px]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default FoodCard;