// src/customer/components/RestaurantCard.jsx
import { useState } from "react";
import { FaStar, FaClock, FaMotorcycle } from "react-icons/fa";

export default function RestaurantCard({ restaurant, setPage, setSelectedRestaurant, setFavourites }) {
  const [imageError, setImageError] = useState(false);

  const handleClick = () => {
    setSelectedRestaurant(restaurant);
    setPage("restaurant");
  };

  // Don't render if it's a cloud kitchen (safety check)
  if (restaurant.businessType === 'cloud_kitchen') {
    return null;
  }

  return (
    <div
      onClick={handleClick}
      className="bg-white rounded-2xl shadow hover:shadow-lg transition-all duration-200 cursor-pointer overflow-hidden group"
    >
      {/* Restaurant Image - ONLY vendor uploaded, NO default food images */}
      <div className="relative h-36 sm:h-40 overflow-hidden bg-gray-100">
        {restaurant.image && !imageError ? (
          <img
            src={restaurant.image}
            alt={restaurant.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={() => setImageError(true)}
          />
        ) : (
          // Simple icon placeholder - NOT a default food image
          <div className="w-full h-full flex items-center justify-center text-gray-400 text-5xl">
            🍽️
          </div>
        )}
        
        {/* Offer Badge - only if exists */}
        {restaurant.promotion && (
          <div className="absolute top-2 left-2 bg-orange-500 text-white text-xs px-2 py-1 rounded-full font-semibold">
            {restaurant.promotion}
          </div>
        )}
        
        {/* Open/Closed Badge */}
        <div className={`absolute bottom-2 left-2 text-xs px-2 py-1 rounded-full font-semibold ${
          restaurant.isOpen !== false 
            ? "bg-green-500 text-white" 
            : "bg-red-500 text-white"
        }`}>
          {restaurant.isOpen !== false ? "Open Now" : "Closed"}
        </div>
      </div>

      {/* Restaurant Info */}
      <div className="p-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="font-bold text-gray-800 text-sm sm:text-base truncate">
              {restaurant.name}
            </h3>
            <p className="text-gray-500 text-xs truncate">
              {Array.isArray(restaurant.cuisine) 
                ? restaurant.cuisine.join(", ") 
                : restaurant.cuisine || "Restaurant"}
            </p>
          </div>
          <div className="flex items-center gap-1 bg-green-50 px-2 py-1 rounded-full ml-2 shrink-0">
            <FaStar className="text-yellow-500 text-xs" />
            <span className="font-semibold text-gray-700 text-xs">
              {typeof restaurant.rating === 'number' ? restaurant.rating.toFixed(1) : restaurant.rating}
            </span>
          </div>
        </div>

        {/* Delivery Info */}
        <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <FaClock className="text-xs" />
            <span>{restaurant.deliveryTime} min</span>
          </div>
          {restaurant.deliveryFee === 0 && (
            <div className="flex items-center gap-1 text-green-600">
              <FaMotorcycle className="text-xs" />
              <span>Free Delivery</span>
            </div>
          )}
        </div>

        {/* Min Order Info */}
        <div className="mt-2 text-xs text-gray-400">
          Min. order: ₹{restaurant.minOrder}
          {restaurant.deliveryFee > 0 && ` + ₹${restaurant.deliveryFee} delivery`}
        </div>
      </div>
    </div>
  );
}