"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authorise, getSession, refreshSession } from "@/lib/auth/session";
import {
  addVariant,
  adjustStock,
  createProduct,
  removeProduct,
  removeVariant,
  backfillProductPhotos,
  restoreVariant,
  updateProductDetails,
  attachProductImages,
  setImageOption,
  removeProductImage,
  saveSettings,
  setHeroImage,
  setProductPrice,
  setStaffActive,
  createStaff,
  updateStaff,
  setStaffPassword,
  updateOwnProfile,
  changeOwnPassword,
  toggleProduct,
} from "@/lib/repo/admin";
import { assignRider, confirmPayment, transitionOrder } from "@/lib/repo/orders";
import { resetStore } from "@/lib/db";
import type { OrderStatus, Role } from "@/lib/types";
import type { ActionState } from "@/lib/actions/state";



/* ----------------------------------------------------------- orders */

export async function advanceOrderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("order:advance");
  if (!auth.ok) return { error: auth.error, ok: null };

  const orderId = String(formData.get("orderId") ?? "");
  const to = String(formData.get("status") ?? "") as OrderStatus;
  const note = String(formData.get("note") ?? "");

  if (to === "CANCELLED") {
    const cancel = await authorise("order:cancel");
    if (!cancel.ok) return { error: "Only a manager can cancel an order.", ok: null };
  }

  const result = await transitionOrder(orderId, to, note, auth.user);
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath("/order", "layout");
  return { error: null, ok: "Order updated." };
}

export async function confirmPaymentAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("order:advance");
  if (!auth.ok) return { error: auth.error, ok: null };

  const code = String(formData.get("code") ?? "");
  const result = await confirmPayment(code, auth.user);
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath(`/order/${code}`);
  return { error: null, ok: "Payment marked as received." };
}

export async function assignRiderAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("order:assign_rider");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await assignRider(
    String(formData.get("orderId") ?? ""),
    String(formData.get("riderId") ?? ""),
    auth.user,
  );
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  return { error: null, ok: "Rider assigned." };
}

/* -------------------------------------------------------- inventory */

export async function adjustStockAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("inventory:adjust");
  if (!auth.ok) return { error: auth.error, ok: null };

  const delta = Number(formData.get("delta") ?? 0);
  if (!Number.isFinite(delta) || delta === 0) return { error: "Enter how many units to add or remove.", ok: null };

  const result = await adjustStock(
    String(formData.get("variantId") ?? ""),
    Math.trunc(delta),
    delta > 0 ? "RESTOCK" : "ADJUSTMENT",
    auth.user,
  );
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  return { error: null, ok: `Stock ${delta > 0 ? "increased" : "reduced"} by ${Math.abs(delta)}.` };
}

/* ---------------------------------------------------------- catalogue */

export async function toggleProductAction(formData: FormData) {
  const auth = await authorise("product:edit");
  if (!auth.ok) return;
  await toggleProduct(String(formData.get("productId") ?? ""), auth.user);
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

export async function setPriceAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("product:edit");
  if (!auth.ok) return { error: auth.error, ok: null };

  // Prices are typed in shillings, stored in cents.
  const shillings = Number(formData.get("price") ?? 0);
  const result = await setProductPrice(String(formData.get("variantId") ?? ""), Math.round(shillings * 100), auth.user);
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  return { error: null, ok: "Price updated." };
}

/* -------------------------------------------------------------- media */

export async function attachImagesAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("product:edit");
  if (!auth.ok) return { error: auth.error, ok: null };

  const productId = String(formData.get("productId") ?? "");
  // The browser uploaded the files itself and sends back only the URLs, so
  // this request is a few hundred bytes however many photos went up.
  const urls = formData
    .getAll("urls")
    .map((value) => String(value).trim())
    .filter((url) => /^https:\/\/[^\s]+$/.test(url));
  if (!urls.length) return { error: "No photos came through — try again.", ok: null };

  const option = String(formData.get("option") ?? "").trim() || null;
  const result = await attachProductImages(productId, urls, option, auth.user);
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  const count = result.added;
  return { error: null, ok: `${count} photo${count === 1 ? "" : "s"} added.` };
}

export async function setImageOptionAction(formData: FormData) {
  const auth = await authorise("product:edit");
  if (!auth.ok) return;
  await setImageOption(
    String(formData.get("productId") ?? ""),
    String(formData.get("url") ?? ""),
    String(formData.get("option") ?? "").trim() || null,
    auth.user,
  );
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

export async function removeImageAction(formData: FormData) {
  const auth = await authorise("product:edit");
  if (!auth.ok) return;
  await removeProductImage(String(formData.get("productId") ?? ""), String(formData.get("url") ?? ""), auth.user);
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

export async function setHeroImageAction(formData: FormData) {
  const auth = await authorise("product:edit");
  if (!auth.ok) return;
  await setHeroImage(String(formData.get("productId") ?? ""), String(formData.get("url") ?? ""), auth.user);
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

/* ----------------------------------------------------- staff & store */

export async function setStaffActiveAction(formData: FormData) {
  const auth = await authorise("staff:manage");
  if (!auth.ok) return;
  await setStaffActive(
    String(formData.get("userId") ?? ""),
    formData.get("active") === "true",
    auth.user,
  );
  revalidatePath("/admin/staff");
}

export async function createStaffAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("staff:manage");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await createStaff(
    {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      role: String(formData.get("role") ?? "SALES") as Role,
      password: String(formData.get("password") ?? ""),
    },
    auth.user,
  );
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin/staff");
  return { error: null, ok: "Staff member added — they can sign in now." };
}

export async function updateStaffAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("staff:manage");
  if (!auth.ok) return { error: auth.error, ok: null };

  const userId = String(formData.get("userId") ?? "");
  const result = await updateStaff(
    userId,
    {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      role: String(formData.get("role") ?? "SALES") as Role,
    },
    auth.user,
  );
  if (!result.ok) return { error: result.error, ok: null };

  // Editing your own row changes the name and email the console greets you by.
  if (userId === auth.user.id) {
    await refreshSession({
      ...auth.user,
      name: String(formData.get("name") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim().toLowerCase(),
    });
  }

  revalidatePath("/admin", "layout");
  return { error: null, ok: "Saved." };
}

export async function setStaffPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("staff:manage");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await setStaffPassword(
    String(formData.get("userId") ?? ""),
    String(formData.get("password") ?? ""),
    auth.user,
  );
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin/staff");
  return { error: null, ok: "New password set — tell them what it is." };
}

/* ------------------------------------------------------- your account */

export async function updateOwnProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSession();
  if (!user) return { error: "Your session expired — sign in again.", ok: null };

  const result = await updateOwnProfile(user.id, {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
  });
  if (!result.ok) return { error: result.error, ok: null };

  await refreshSession(result.user);
  revalidatePath("/admin", "layout");
  return { error: null, ok: "Your details are saved." };
}

export async function changeOwnPasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSession();
  if (!user) return { error: "Your session expired — sign in again.", ok: null };

  const next = String(formData.get("password") ?? "");
  if (next !== String(formData.get("confirm") ?? "")) {
    return { error: "The two new passwords don't match.", ok: null };
  }

  const result = await changeOwnPassword(user.id, String(formData.get("current") ?? ""), next);
  if (!result.ok) return { error: result.error, ok: null };

  return { error: null, ok: "Password changed." };
}

export async function saveSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("settings:manage");
  if (!auth.ok) return { error: auth.error, ok: null };

  const freeOver = Number(formData.get("freeDeliveryOver") ?? 0);
  await saveSettings(
    {
      storeName: String(formData.get("storeName") ?? "").trim() || "Bello Beauty",
      tagline: String(formData.get("tagline") ?? "").trim(),
      address: String(formData.get("address") ?? "").trim(),
      hours: String(formData.get("hours") ?? "").trim(),
      whatsapp: String(formData.get("whatsapp") ?? "").replace(/\D/g, ""),
      supportPhone: String(formData.get("supportPhone") ?? "").trim(),
      freeDeliveryOver: Math.max(0, Math.round(freeOver * 100)),
      mpesaEnabled: formData.get("mpesaEnabled") === "on",
      cardEnabled: formData.get("cardEnabled") === "on",
      codEnabled: formData.get("codEnabled") === "on",
    },
    auth.user,
  );

  revalidatePath("/", "layout");
  return { error: null, ok: "Settings saved." };
}

/** Puts the demo back to its seeded state — owner only. */
export async function resetDemoAction(_prev: ActionState): Promise<ActionState> {
  const auth = await authorise("settings:manage");
  if (!auth.ok) return { error: auth.error, ok: null };
  await resetStore();
  revalidatePath("/", "layout");
  return { error: null, ok: "Demo data restored." };
}

/* ------------------------------------------------- catalogue CRUD */

/** Reads the dynamic Option-name/Option-value pairs posted by the editor forms. */
function readOptions(formData: FormData): Record<string, string> {
  const options: Record<string, string> = {};
  for (let i = 0; i < 4; i++) {
    const name = String(formData.get(`optionName${i}`) ?? "").trim();
    const value = String(formData.get(`optionValue${i}`) ?? "").trim();
    if (name && value) options[name] = value;
  }
  return options;
}

function readTags(formData: FormData): string[] {
  return String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 6);
}

export async function createProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("product:edit");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await createProduct(
    {
      name: String(formData.get("name") ?? ""),
      categoryId: String(formData.get("categoryId") ?? ""),
      summary: String(formData.get("summary") ?? ""),
      description: String(formData.get("description") ?? ""),
      tags: readTags(formData),
      featured: formData.get("featured") === "on",
      options: readOptions(formData),
      // Prices are typed in shillings, stored in cents.
      price: Math.round(Number(formData.get("price") ?? 0) * 100),
      stock: Number(formData.get("stock") ?? 0),
    },
    auth.user,
  );
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  redirect(`/admin/products/${result.productId}?created=1`);
}

export async function updateProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("product:edit");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await updateProductDetails(
    String(formData.get("productId") ?? ""),
    {
      name: String(formData.get("name") ?? ""),
      categoryId: String(formData.get("categoryId") ?? ""),
      summary: String(formData.get("summary") ?? ""),
      description: String(formData.get("description") ?? ""),
      tags: readTags(formData),
      featured: formData.get("featured") === "on",
    },
    auth.user,
  );
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  return { error: null, ok: "Product details saved." };
}

export async function addVariantAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("product:edit");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await addVariant(
    String(formData.get("productId") ?? ""),
    {
      options: readOptions(formData),
      price: Math.round(Number(formData.get("price") ?? 0) * 100),
      stock: Number(formData.get("stock") ?? 0),
    },
    auth.user,
  );
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  return { error: null, ok: "Option added and stock recorded." };
}

export async function removeVariantAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("product:edit");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await removeVariant(String(formData.get("variantId") ?? ""), auth.user);
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  return {
    error: null,
    ok: result.retained
      ? "Option retired — past orders keep their history."
      : "Option deleted.",
  };
}

export async function backfillPhotosAction(_prev: ActionState): Promise<ActionState> {
  const auth = await authorise("product:edit");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await backfillProductPhotos(auth.user);
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  return {
    error: null,
    ok: result.updated
      ? `${result.updated} product${result.updated === 1 ? "" : "s"} now have photos. ${result.remaining} still need their own.`
      : "Every product that has a demo photo already has it.",
  };
}

export async function restoreVariantAction(formData: FormData) {
  const auth = await authorise("product:edit");
  if (!auth.ok) return;
  await restoreVariant(String(formData.get("variantId") ?? ""), auth.user);
  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
}

export async function removeProductAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await authorise("product:edit");
  if (!auth.ok) return { error: auth.error, ok: null };

  const result = await removeProduct(String(formData.get("productId") ?? ""), auth.user);
  if (!result.ok) return { error: result.error, ok: null };

  revalidatePath("/admin", "layout");
  revalidatePath("/", "layout");
  redirect(result.retained ? "/admin/products?archived=1" : "/admin/products?deleted=1");
}
