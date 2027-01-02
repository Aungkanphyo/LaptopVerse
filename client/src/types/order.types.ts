export type OrderStatus = 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';
export type PaymentStatus = 'pending' | 'succeeded' | 'failed';
export type SettlementMethod = 'online' | 'cod_upfront' | 'cod_deferred';
export type SettlementStatus = 'pending' | 'received' | 'cancelled';
export type SettlementStatusFilter = 'all' | 'received' | 'pending';
export type CodSettlementInputType = Extract<SettlementMethod, 'cod_upfront' | 'cod_deferred'>;

export interface ISettlementInfo {
    method?: SettlementMethod;
    status: SettlementStatus;
    receivedAt?: string;
    reference?: string;
    note?: string;
}

export interface IShippingInfo {
    address: string;
    city: string;
    phoneNo: string;
    postalCode: string;
    country: string;
}
export interface IOrderItem {
    name: string;
    quantity: number;
    price: number;
    image: string;
    product?: string;
}
export interface ICreateOrderRequest {
    shippingInfo: IShippingInfo;
    orderItems: Array<{
        name: string;
        quantity: number;
        price: number;
        image: string;
        product: string;
    }>;
    paymentInfo: {
        id?: string;
        status: string;
        slipUrl?: string;
    };
    itemsPrice: number;
    totalPrice: number;
    slipFile?: File | null;
}
export interface IOrder {
    _id: string;
    orderCode: string;
    shippingInfo: IShippingInfo;
    orderItems: IOrderItem[];
    paymentInfo: {
        id?: string;
        status: PaymentStatus;
        slipUrl?: string;
        slipPublicId?: string;
    };
    paidAt?: string;
    settlementInfo?: ISettlementInfo;
    itemsPrice?: number;
    totalPrice: number;
    orderStatus: OrderStatus;
    deliveredAt?: string;
    trackingInfo?: {
        courierName?: string;
        trackingNumber?: string;
    };
    cancellationReason?: string;
    createdAt: string;
    updatedAt?: string;
}

export interface ICreateOrderResponse {
    success: boolean;
    order: IOrder;
}

// Admin Order Details Interface
export interface IAdminOrder extends IOrder {
    user: {
        _id: string;
        fullName?: string;
        name?: string;
        email: string;
    };
}
// Verify Payment Request Payload Interface
export interface IVerifyPaymentRequest {
    id: string;
    paymentStatus: 'succeeded' | 'failed';
    rejectionReason?: string;
}

export interface IUpdateOrderStatusRequest {
    id: string;
    status: OrderStatus;
    courierName?: string;
    trackingNumber?: string;
    cancellationReason?: string;
    codSettlementType?: CodSettlementInputType;
    settlementReference?: string;
    settlementNote?: string;
}

export interface ISettleCodOrderRequest {
    id: string;
    reference?: string;
    note?: string;
    receivedAt?: string;
}

export interface IBulkSettleCodOrdersRequest {
    orderIds: string[];
    reference?: string;
    note?: string;
    receivedAt?: string;
}

export interface IBulkSettleCodOrdersResponse {
    success: boolean;
    message: string;
    settledCount: number;
    settledAmount: number;
    orderIds: string[];
}

export type PaymentMethodFilter = 'all' | 'cod' | 'online';

// Get All Orders Admin Query Parameters
export interface IGetAllOrdersAdminParams {
    page?: number;
    limit?: number;
    keyword?: string;
    status?: string;
    paymentStatus?: string;
    paymentMethod?: PaymentMethodFilter;
    settlementStatus?: SettlementStatusFilter;
    startDate?: string;
    endDate?: string;
}

// Paginated Response Interface
export interface IGetAllOrdersAdminResponse {
    success: boolean;
    count: number;
    total: number;
    totalPages: number;
    page: number;
    limit: number;
    totalAmount: number;
    confirmedAmount?: number;
    confirmedCount?: number;
    receivedAmount?: number;
    receivedCount?: number;
    pendingCodAmount?: number;
    pendingCodCount?: number;
    orders: IAdminOrder[];
}

export interface ITrackOrderRequest {
    orderCode: string;
    phoneNo: string;
}