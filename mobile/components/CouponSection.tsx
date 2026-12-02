import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCartStore } from '../store/cartStore';
import { useTheme } from '../hooks/useTheme';

interface CouponSectionProps {
  /** Whether to show horizontal spacing matching checkout sections vs cart container */
  variant?: 'cart' | 'checkout';
}

export default function CouponSection({ variant = 'cart' }: CouponSectionProps) {
  const { colors } = useTheme();
  const {
    cart,
    availableCoupons,
    fetchAvailableCoupons,
    applyCoupon,
    removeCoupon,
    isLoading,
  } = useCartStore();

  const [codeInput, setCodeInput] = useState('');
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    fetchAvailableCoupons();
  }, [fetchAvailableCoupons]);

  const appliedCode = cart?.coupon?.code;

  const handleApply = async (codeToApply?: string) => {
    const code = (codeToApply ?? codeInput).trim().toUpperCase();
    if (!code) {
      Alert.alert('Enter Coupon', 'Please enter a coupon code.');
      return;
    }
    setApplying(true);
    const ok = await applyCoupon(code);
    setApplying(false);
    if (ok) {
      setCodeInput('');
      Alert.alert('Offer Applied', `Coupon "${code}" has been applied!`);
    } else {
      const errMsg = useCartStore.getState().error || 'This coupon cannot be applied to your cart.';
      Alert.alert('Coupon Error', errMsg);
    }
  };

  const handleRemove = async () => {
    setApplying(true);
    await removeCoupon();
    setApplying(false);
  };

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 16,
        padding: 16,
        marginTop: variant === 'cart' ? 12 : 0,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <Ionicons name="pricetag-outline" size={18} color="#EAB308" />
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>
          Coupons &amp; Offers
        </Text>
      </View>

      {appliedCode ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#ECFDF5',
            borderWidth: 1,
            borderColor: '#6EE7B7',
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#065F46' }}>
              {appliedCode} applied
            </Text>
            <Text style={{ fontSize: 12, color: '#047857', marginTop: 2 }}>
              Saving ₹{cart?.discount || cart?.coupon?.discount || 0} on this order
            </Text>
          </View>
          <TouchableOpacity onPress={handleRemove} disabled={applying || isLoading}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#DC2626' }}>Remove</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={codeInput}
            onChangeText={setCodeInput}
            placeholder="Enter promo code"
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="characters"
            style={{
              flex: 1,
              backgroundColor: colors.background,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontSize: 14,
              color: colors.text,
            }}
          />
          <TouchableOpacity
            onPress={() => handleApply()}
            disabled={applying || isLoading}
            style={{
              backgroundColor: colors.text,
              borderRadius: 10,
              paddingHorizontal: 16,
              justifyContent: 'center',
              alignItems: 'center',
              opacity: applying ? 0.6 : 1,
            }}
          >
            {applying ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Text style={{ color: colors.surface, fontWeight: '700', fontSize: 14 }}>Apply</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {availableCoupons.length > 0 && !appliedCode && (
        <View style={{ marginTop: 14, gap: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary }}>
            Available Offers (tap to apply)
          </Text>
          {availableCoupons.map((c) => {
            const discountText =
              c.discountType === 'percentage'
                ? `${c.discountValue}% OFF${c.maxDiscount ? ` (up to ₹${c.maxDiscount})` : ''}`
                : `₹${c.discountValue} OFF`;
            return (
              <TouchableOpacity
                key={c._id}
                onPress={() => handleApply(c.code)}
                disabled={applying || isLoading}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderStyle: 'dashed',
                  borderColor: '#EAB308',
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: colors.text }}>
                      {c.code}
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#B45309' }}>
                      • {discountText}
                    </Text>
                  </View>
                  {c.description ? (
                    <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }} numberOfLines={2}>
                      {c.description}
                    </Text>
                  ) : null}
                  {(c.minOrderValue || 0) > 0 && (
                    <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                      Min order ₹{c.minOrderValue}
                    </Text>
                  )}
                </View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#EAB308' }}>APPLY</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}
