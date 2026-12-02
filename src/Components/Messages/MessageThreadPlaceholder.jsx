/**
 * Placeholder for the live message thread (sending/receiving messages,
 * real-time updates, etc.) — that part is being built separately. This
 * component is the seam: swap its contents for the real thread/composer
 * without needing to touch SwapChatPage or the map above it.
 */
export default function MessageThreadPlaceholder() {
  return (
    <div className="message-thread-placeholder">
      <p>💬 Messaging is coming soon.</p>
      <p>
        Once it's wired up, you'll be able to negotiate the swap/price here
        and see the agreed location update above automatically.
      </p>
      <input type="text" placeholder="Send a message..." disabled />
    </div>
  );
}
