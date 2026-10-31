import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const expoPushEndpoint = 'https://exp.host/--/api/v2/push/send';

serve(async (req) => {
  try {
    const payload = await req.json();
    
    // Webhook payload typically has `type`, `table`, `record`, and `old_record`
    const { type, table, record, old_record } = payload;
    
    if (table !== 'orders') {
      return new Response('Not an orders event', { status: 200 });
    }

    // Initialize Supabase Client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    let targetUserId = null;
    let pushTitle = '';
    let pushBody = '';
    let pushData = {};

    if (type === 'INSERT') {
      // New Order Placed - Notify Merchant
      let measureText = '';
      if (record.selected_size) measureText += ` [Size: ${record.selected_size}]`;
      if (record.custom_measurement) measureText += ` [Custom: ${record.custom_measurement}]`;
      
      targetUserId = record.merchant_id;
      pushTitle = 'New Order Placed!';
      pushBody = `You received a new order #${record.id.substring(0, 8)}. Total: ₹${record.total_amount}.${measureText}`;
      pushData = { route: 'MerchantOrders', orderId: record.id };
    } 
    else if (type === 'UPDATE' && old_record && record.status !== old_record.status) {
      if (record.status === 'cancelled') {
        // Order Cancelled - Notify Merchant
        targetUserId = record.merchant_id;
        pushTitle = 'Order Cancelled';
        pushBody = `Order #${record.id.substring(0, 8)} was cancelled by the customer.`;
        pushData = { route: 'MerchantOrders', orderId: record.id };
      } else {
        // Status Update - Notify Buyer
        targetUserId = record.buyer_id;
        pushTitle = 'Order Update';
        pushBody = `Your order #${record.id.substring(0, 8)} status is now: ${record.status.toUpperCase()}`;
        pushData = { route: 'OrderHistory', orderId: record.id };
      }
    } else {
      return new Response('No relevant status change', { status: 200 });
    }

    if (!targetUserId) {
      return new Response('No target user identified', { status: 200 });
    }

    // Fetch the target user's Expo Push Token
    const { data: user, error } = await supabaseClient
      .from('users')
      .select('expo_push_token')
      .eq('id', targetUserId)
      .single();

    if (error || !user?.expo_push_token) {
      console.log('No push token found for user:', targetUserId);
      return new Response('No push token found', { status: 200 });
    }

    // Send to Expo
    const expoResponse = await fetch(expoPushEndpoint, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: user.expo_push_token,
        sound: 'default',
        title: pushTitle,
        body: pushBody,
        data: pushData,
      }),
    });

    const expoResult = await expoResponse.json();
    console.log('Expo push result:', expoResult);

    return new Response(JSON.stringify(expoResult), {
      headers: { 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('Error processing push notification:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
