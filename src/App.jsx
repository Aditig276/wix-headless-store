import { useEffect, useState } from "react";
import { media } from "@wix/sdk";
import { wixClient } from "./services/wixClient";
import "./App.css";

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cart, setCart] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);

  const [addingProductId, setAddingProductId] = useState(null);
  const [updatingLineItemId, setUpdatingLineItemId] = useState(null);

  // ==========================================
  // GET IMAGE URL
  // ==========================================
  function getImageUrl(image) {
    if (!image) {
      return null;
    }

    try {
      if (typeof image === "string") {
        return media.getImageUrl(image).url;
      }

      if (typeof image === "object") {
        if (image.url) {
          return image.url;
        }

        if (image.src) {
          return media.getImageUrl(image.src).url;
        }

        if (image.image) {
          return getImageUrl(image.image);
        }
      }
    } catch {
      return null;
    }

    return null;
  }

  // ==========================================
  // UPDATE CART STATE
  // ==========================================
  function updateCartState(newCart) {
    if (!newCart) {
      setCart(null);
      setCartCount(0);
      return;
    }

    setCart(newCart);

    const count = (newCart.lineItems || []).reduce(
      (total, item) =>
        total + Number(item.quantity || 0),
      0
    );

    setCartCount(count);
  }

  // ==========================================
  // GET CART FROM WIX RESPONSE
  // ==========================================
  function getCartFromResponse(response) {
    return response?.cart || response || null;
  }

  // ==========================================
  // ADD TO CART
  // ==========================================
  async function addToCart(product) {
    try {
      setAddingProductId(product._id);

      const response =
        await wixClient.currentCart.addToCurrentCart({
          lineItems: [
            {
              catalogReference: {
                appId:
                  "215238eb-22a5-4c36-9e7b-e7c08025e04e",
                catalogItemId: product._id,
              },
              quantity: 1,
            },
          ],
        });

      console.log(
        "ADD TO CART RESPONSE:",
        response
      );

      const updatedCart =
        getCartFromResponse(response);

      updateCartState(updatedCart);
      setCartOpen(true);
    } catch (err) {
      console.error(
        "ADD TO CART ERROR:",
        err
      );

      alert(
        err?.message ||
          "Unable to add to cart."
      );
    } finally {
      setAddingProductId(null);
    }
  }

  // ==========================================
  // CHANGE QUANTITY
  // ==========================================
  async function changeQuantity(
    lineItemId,
    newQuantity
  ) {
    if (!lineItemId || newQuantity < 1) {
      return;
    }

    try {
      setUpdatingLineItemId(lineItemId);

      const response =
        await wixClient.currentCart
          .updateCurrentCartLineItemQuantity([
            {
              _id: lineItemId,
              quantity: newQuantity,
            },
          ]);

      console.log(
        "QUANTITY UPDATE RESPONSE:",
        response
      );

      const returnedCart =
        getCartFromResponse(response);

      if (
        returnedCart &&
        Array.isArray(returnedCart.lineItems)
      ) {
        updateCartState(returnedCart);
      } else {
        // Fallback: update the local cart without
        // making another getCurrentCart request.
        setCart((currentCart) => {
          if (!currentCart) {
            return currentCart;
          }

          const updatedLineItems =
            (currentCart.lineItems || []).map(
              (item) =>
                item._id === lineItemId
                  ? {
                      ...item,
                      quantity: newQuantity,
                    }
                  : item
            );

          const updatedCart = {
            ...currentCart,
            lineItems: updatedLineItems,
          };

          const count =
            updatedLineItems.reduce(
              (total, item) =>
                total +
                Number(item.quantity || 0),
              0
            );

          setCartCount(count);

          return updatedCart;
        });
      }
    } catch (err) {
      console.error(
        "QUANTITY UPDATE ERROR:",
        err
      );

      alert(
        err?.message ||
          "Unable to update quantity."
      );
    } finally {
      setUpdatingLineItemId(null);
    }
  }

  // ==========================================
  // REMOVE ITEM
  // ==========================================
  async function removeItem(lineItemId) {
    if (!lineItemId) {
      return;
    }

    try {
      setUpdatingLineItemId(lineItemId);

      const response =
        await wixClient.currentCart
          .removeLineItemsFromCurrentCart([
            lineItemId,
          ]);

      console.log(
        "REMOVE RESPONSE:",
        response
      );

      const returnedCart =
        getCartFromResponse(response);

      if (
        returnedCart &&
        Array.isArray(returnedCart.lineItems)
      ) {
        updateCartState(returnedCart);
      } else {
        // Fallback: update local cart directly.
        setCart((currentCart) => {
          if (!currentCart) {
            return null;
          }

          const updatedLineItems =
            (currentCart.lineItems || []).filter(
              (item) =>
                item._id !== lineItemId
            );

          const updatedCart = {
            ...currentCart,
            lineItems: updatedLineItems,
          };

          const count =
            updatedLineItems.reduce(
              (total, item) =>
                total +
                Number(item.quantity || 0),
              0
            );

          setCartCount(count);

          return updatedCart;
        });
      }
    } catch (err) {
      console.error(
        "REMOVE ERROR:",
        err
      );

      alert(
        err?.message ||
          "Unable to remove item."
      );
    } finally {
      setUpdatingLineItemId(null);
    }
  }

  // ==========================================
  // LOAD PRODUCTS
  // ==========================================
  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const response =
          await wixClient.productsV3
            .queryProducts()
            .find();

        console.log(
          "WIX PRODUCTS:",
          response?.items
        );

        setProducts(
          response?.items || []
        );
      } catch (err) {
        console.error(
          "WIX PRODUCT ERROR:",
          err
        );

        setError(
          "Unable to load products."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  // IMPORTANT:
  // There is intentionally NO getCurrentCart()
  // call when the page loads.
  //
  // This prevents the 404:
  // OWNED_CART_NOT_FOUND
  //
  // The cart is created by Add to Cart and
  // maintained from the API responses.

  // ==========================================
  // LOADING STATE
  // ==========================================
  if (loading) {
    return (
      <div className="message">
        Loading products...
      </div>
    );
  }

  // ==========================================
  // ERROR STATE
  // ==========================================
  if (error) {
    return (
      <div className="message error">
        {error}
      </div>
    );
  }

  // ==========================================
  // CART TOTAL
  // ==========================================
  const cartTotal = (
    cart?.lineItems || []
  ).reduce((total, item) => {
    const price = Number(
      item.price?.amount || 0
    );

    const quantity = Number(
      item.quantity || 0
    );

    return total + price * quantity;
  }, 0);

  // ==========================================
  // PAGE
  // ==========================================
  return (
    <div className="shop">

      {/* HEADER */}
      <header className="header">

        <h1>
          Wix Mini Shop
        </h1>

        <button
          type="button"
          className="cart-button"
          onClick={() =>
            setCartOpen(true)
          }
        >
          🛒 Cart
          {cartCount > 0 &&
            ` (${cartCount})`}
        </button>

      </header>

      {/* PRODUCT GRID */}
      <main className="product-grid">

        {products.map((product) => {

          const image =
            product.media?.main?.image
              ? media.getImageUrl(
                  product.media.main.image
                ).url
              : null;

          const price =
            product.actualPriceRange
              ?.minValue?.amount ||
            product.price?.price;

          const isAdding =
            addingProductId ===
            product._id;

          return (
            <article
              className="product-card"
              key={product._id}
            >

              {/* IMAGE */}
              <div className="product-image">

                {image ? (
                  <img
                    src={image}
                    alt={
                      product.name ||
                      "Product"
                    }
                  />
                ) : (
                  <div className="no-image">
                    No image
                  </div>
                )}

              </div>

              {/* PRODUCT DETAILS */}
              <div className="product-info">

                <h2>
                  {product.name}
                </h2>

                <p className="price">
                  {price
                    ? `₹${price}`
                    : "Price unavailable"}
                </p>

                <button
                  type="button"
                  className="add-button"
                  onClick={() =>
                    addToCart(product)
                  }
                  disabled={isAdding}
                >
                  {isAdding
                    ? "Adding..."
                    : "Add to Cart"}
                </button>

              </div>

            </article>
          );
        })}

      </main>

      {/* CART DRAWER */}
      {cartOpen && (
        <div className="cart-overlay">

          <div className="cart-drawer">

            {/* CART HEADER */}
            <div className="cart-header">

              <h2>
                Your Cart
              </h2>

              <button
                type="button"
                className="cart-close"
                onClick={() =>
                  setCartOpen(false)
                }
              >
                ×
              </button>

            </div>

            {/* CART ITEMS */}
            <div className="cart-items">

              {!cart?.lineItems ||
              cart.lineItems.length === 0 ? (

                <p className="empty-cart">
                  Your cart is empty.
                </p>

              ) : (

                cart.lineItems.map(
                  (item) => {

                    const lineItemId =
                      item._id;

                    const itemName =
                      item.productName
                        ?.original ||
                      item.productName
                        ?.translated ||
                      "Product";

                    const itemPrice =
                      Number(
                        item.price?.amount ||
                        0
                      );

                    const quantity =
                      Number(
                        item.quantity || 0
                      );

                    const itemTotal =
                      itemPrice *
                      quantity;

                    const itemImage =
                      getImageUrl(
                        item.image
                      );

                    const isUpdating =
                      updatingLineItemId ===
                      lineItemId;

                    return (
                      <div
                        className="cart-item"
                        key={lineItemId}
                      >

                        {/* CART IMAGE */}
                        <div className="cart-item-image">

                          {itemImage ? (
                            <img
                              src={
                                itemImage
                              }
                              alt={
                                itemName
                              }
                            />
                          ) : (
                            <div className="no-cart-image">
                              No image
                            </div>
                          )}

                        </div>

                        {/* CART DETAILS */}
                        <div className="cart-item-details">

                          <h3>
                            {itemName}
                          </h3>

                          <p>
                            ₹
                            {itemPrice.toFixed(
                              2
                            )}
                          </p>

                          {/* QUANTITY */}
                          <div className="quantity-controls">

                            <button
                              type="button"
                              onClick={() =>
                                changeQuantity(
                                  lineItemId,
                                  quantity - 1
                                )
                              }
                              disabled={
                                isUpdating ||
                                quantity <= 1
                              }
                            >
                              −
                            </button>

                            <span>
                              {quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                changeQuantity(
                                  lineItemId,
                                  quantity + 1
                                )
                              }
                              disabled={
                                isUpdating
                              }
                            >
                              +
                            </button>

                          </div>

                          {/* REMOVE */}
                          <button
                            type="button"
                            className="remove-button"
                            onClick={() =>
                              removeItem(
                                lineItemId
                              )
                            }
                            disabled={
                              isUpdating
                            }
                          >
                            {isUpdating
                              ? "Updating..."
                              : "Remove"}
                          </button>

                        </div>

                        {/* ITEM TOTAL */}
                        <div className="cart-item-total">

                          ₹
                          {itemTotal.toFixed(
                            2
                          )}

                        </div>

                      </div>
                    );
                  }
                )
              )}

            </div>

            {/* CART FOOTER */}
            <div className="cart-footer">

              <div className="cart-total">

                <strong>
                  Total
                </strong>

                <strong>
                  ₹
                  {cartTotal.toFixed(
                    2
                  )}
                </strong>

              </div>

              <button
                type="button"
                className="close-cart-button"
                onClick={() =>
                  setCartOpen(false)
                }
              >
                Continue Shopping
              </button>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

export default App;