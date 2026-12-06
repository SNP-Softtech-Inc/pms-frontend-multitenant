

// import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Typography,
//   Button,
//   Paper,
//   Alert,
//   TextField,
//   MenuItem,
//   FormControl,
//   InputLabel,
//   Select,
//   FormHelperText,
//   Card,
//   CardContent,
//   Grid,Divider,InputAdornment
// } from '@mui/material';
// import { NavigateBefore, CheckCircle } from '@mui/icons-material';



// const PaymentStep = ({ 
//   formData, 
//   updateFormData, 
//   stepErrors, 
//   setStepErrors,
//   nextStep, 
//   prevStep 
// }) => {
//   const [touched, setTouched] = useState({});

//   useEffect(() => {
//     // Calculate total amount based on services option
//     let totalAmount = 0;
    
//     if (formData.services.option === 'invoice') {
//       totalAmount = formData.services.invoices.reduce((sum, invoice) => 
//         sum + (parseFloat(invoice.totalAmount) || 0), 0
//       );
//     } else if (formData.services.option === 'services') {
//       totalAmount = parseFloat(formData.services.itemizedData?.totalAmount) || 0;
//     }
    
//     updateFormData('payments', { amount: totalAmount });
//   }, [formData.services, updateFormData]);

//   // Validate payment step
//   const validatePaymentStep = () => {
//     const newErrors = {};
    
//     if (!formData.payments.method?.trim()) {
//       newErrors.method = 'Payment method is required';
//     }
    
//     if (!formData.payments.amount || parseFloat(formData.payments.amount) <= 0) {
//       newErrors.amount = 'Valid amount is required';
//     }
    
//     setStepErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   // Clear specific error when field is updated
//   const clearFieldError = (field) => {
//     if (stepErrors[field]) {
//       setStepErrors(prev => {
//         const newErrors = { ...prev };
//         delete newErrors[field];
//         return newErrors;
//       });
//     }
//   };

//   const handleFieldChange = (field, value) => {
//     updateFormData('payments', { [field]: value });
    
//     // Clear error when user starts typing/selecting
//     if (value && value.toString().trim() !== '') {
//       clearFieldError(field);
//     }
//   };

//   const handleBlur = (field) => {
//     setTouched(prev => ({ ...prev, [field]: true }));
//   };

//   const paymentMethods = [
//     'Credit Card',
//     'Bank Transfer', 
//     'PayPal',
//     'Cash',
//     'Check',
//     'Other'
//   ];

//   // Determine the source of the amount for display
//   const getAmountSource = () => {
//     if (formData.services.option === 'invoice') {
//       const invoiceCount = formData.services.invoices?.length || 0;
//       return invoiceCount > 1 
//         ? `Total from ${invoiceCount} invoices` 
//         : 'Total from invoice';
//     } else if (formData.services.option === 'services') {
//       return 'Total from itemized services';
//     }
//     return 'Calculated total';
//   };

//   return (
//     <Box>
//       <Typography variant="h4" gutterBottom color="primary" fontWeight="600" sx={{ mb: 4 }}>
//         Payment Information
//       </Typography>

//       {/* Show validation errors */}
//       {Object.keys(stepErrors).length > 0 && (
//         <Alert severity="error" sx={{ mb: 3 }}>
//           Please fix the following errors:
//           {stepErrors.method && <Box>- {stepErrors.method}</Box>}
//           {stepErrors.amount && <Box>- {stepErrors.amount}</Box>}
//         </Alert>
//       )}

//       <Grid container spacing={3}>
//         <Grid item xs={12} md={8}>
//           <Paper elevation={0} sx={{ p: 3, mb: 3, backgroundColor: 'grey.50' }}>
//             <Typography variant="h6" gutterBottom color="primary">
//               Payment Details
//             </Typography>

//             <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
//               Configure how you would like to receive payments for this proposal.
//             </Typography>

//             <FormControl 
//               fullWidth 
//               error={!!stepErrors.method} 
//               sx={{ mb: 3 }}
//               onBlur={() => handleBlur('method')}
//             >
//               <InputLabel>Payment Method *</InputLabel>
//               <Select
//                 value={formData.payments.method || ''}
//                 onChange={(e) => handleFieldChange('method', e.target.value)}
//                 label="Payment Method *"
//               >
//                 <MenuItem value="">
//                   <em>Select Payment Method</em>
//                 </MenuItem>
//                 {paymentMethods.map(method => (
//                   <MenuItem key={method} value={method}>
//                     {method}
//                   </MenuItem>
//                 ))}
//               </Select>
//               {stepErrors.method && (
//                 <FormHelperText error>{stepErrors.method}</FormHelperText>
//               )}
//             </FormControl>

//             <Box sx={{ mb: 2 }}>
//               <TextField
//                 fullWidth
//                 label="Total Amount *"
//                 type="number"
//                 value={formData.payments.amount || 0}
//                 onChange={(e) => handleFieldChange('amount', parseFloat(e.target.value) || 0)}
//                 error={!!stepErrors.amount}
//                 helperText={stepErrors.amount || getAmountSource()}
//                 InputProps={{
//                   readOnly: true,
//                   startAdornment: <InputAdornment position="start">$</InputAdornment>,
//                 }}
//                 onBlur={() => handleBlur('amount')}
//               />
//             </Box>

//             {/* Additional Payment Information based on method */}
//             {formData.payments.method && (
//               <Box sx={{ mt: 3, p: 2, backgroundColor: 'background.default', borderRadius: 1 }}>
//                 <Typography variant="subtitle2" color="primary" gutterBottom>
//                   {formData.payments.method} Instructions
//                 </Typography>
//                 <Typography variant="body2" color="text.secondary">
//                   {formData.payments.method === 'Credit Card' && 
//                     'Clients will be able to pay securely online using credit cards.'}
//                   {formData.payments.method === 'Bank Transfer' && 
//                     'Provide your bank account details to clients for direct transfers.'}
//                   {formData.payments.method === 'PayPal' && 
//                     'Clients will be redirected to PayPal to complete their payment.'}
//                   {formData.payments.method === 'Cash' && 
//                     'Arrange for cash payment upon service completion or delivery.'}
//                   {formData.payments.method === 'Check' && 
//                     'Provide your mailing address for clients to send checks.'}
//                   {formData.payments.method === 'Other' && 
//                     'Specify any special payment instructions for your clients.'}
//                 </Typography>
                
//                 {/* Additional fields for specific payment methods */}
//                 {formData.payments.method === 'Bank Transfer' && (
//                   <TextField
//                     fullWidth
//                     label="Bank Account Details (Optional)"
//                     multiline
//                     rows={2}
//                     placeholder="Bank name, account number, routing number..."
//                     sx={{ mt: 2 }}
//                     onChange={(e) => handleFieldChange('bankDetails', e.target.value)}
//                     value={formData.payments.bankDetails || ''}
//                   />
//                 )}
                
//                 {formData.payments.method === 'Other' && (
//                   <TextField
//                     fullWidth
//                     label="Special Instructions (Optional)"
//                     multiline
//                     rows={2}
//                     placeholder="Describe your preferred payment method..."
//                     sx={{ mt: 2 }}
//                     onChange={(e) => handleFieldChange('specialInstructions', e.target.value)}
//                     value={formData.payments.specialInstructions || ''}
//                   />
//                 )}
//               </Box>
//             )}
//           </Paper>

//           {/* Payment Summary */}
//           <Paper elevation={0} sx={{ p: 3, border: 1, borderColor: 'divider' }}>
//             <Typography variant="h6" gutterBottom color="primary">
//               Payment Summary
//             </Typography>
            
//             <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
//               <Typography variant="body2">Service Type:</Typography>
//               <Typography variant="body2" fontWeight="medium">
//                 {formData.services.option === 'invoice' ? 'Invoicing' : 'Itemized Services'}
//               </Typography>
//             </Box>
            
//             <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
//               <Typography variant="body2">Total Amount:</Typography>
//               <Typography variant="body2" fontWeight="medium">
//                 ${parseFloat(formData.payments.amount || 0).toFixed(2)}
//               </Typography>
//             </Box>
            
//             <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
//               <Typography variant="body2">Payment Method:</Typography>
//               <Typography variant="body2" fontWeight="medium">
//                 {formData.payments.method || 'Not specified'}
//               </Typography>
//             </Box>
            
//             <Divider sx={{ my: 2 }} />
            
//             <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
//               <Typography variant="body1" fontWeight="bold">
//                 Client Will Pay:
//               </Typography>
//               <Typography variant="body1" fontWeight="bold" color="primary">
//                 ${parseFloat(formData.payments.amount || 0).toFixed(2)}
//               </Typography>
//             </Box>
//           </Paper>
//         </Grid>
        
//         {/* Help Section */}
//         <Grid item xs={12} md={4}>
//           <Paper elevation={0} sx={{ p: 3, backgroundColor: 'info.light', border: 1, borderColor: 'info.main' }}>
//             <Typography variant="h6" gutterBottom color="info.dark">
//               💡 Payment Tips
//             </Typography>
//             <Typography variant="body2" sx={{ mb: 2 }}>
//               <strong>Credit Card:</strong> Best for online payments and faster processing.
//             </Typography>
//             <Typography variant="body2" sx={{ mb: 2 }}>
//               <strong>Bank Transfer:</strong> Lower fees, good for large amounts.
//             </Typography>
//             <Typography variant="body2" sx={{ mb: 2 }}>
//               <strong>PayPal:</strong> Familiar to most clients, secure.
//             </Typography>
//             <Typography variant="body2">
//               <strong>Cash/Check:</strong> Traditional methods, may require more follow-up.
//             </Typography>
//           </Paper>
//         </Grid>
//       </Grid>
//     </Box>
//   );
// };



// export default PaymentStep;


import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '../../../../components/ui/card';
import { Button } from '../../../../components/ui/button';
import { Alert, AlertDescription } from '../../../../components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../../components/ui/select';
import { Input } from '../../../../components/ui/input';
import { Label } from '../../../../components/ui/label';
import { Textarea } from '../../../../components/ui/textarea';
import { Separator } from '../../../../components/ui/separator';
import {  CreditCard, Banknote, DollarSign } from 'lucide-react';

const PaymentStep = ({ 
  formData, 
  updateFormData, 
  stepErrors, 
  setStepErrors,
  nextStep, 
  prevStep 
}) => {
  const [touched, setTouched] = useState({});

  useEffect(() => {
    // Calculate total amount based on services option
    let totalAmount = 0;
    
    if (formData.services.option === 'invoice') {
      totalAmount = formData.services.invoices.reduce((sum, invoice) => 
        sum + (parseFloat(invoice.totalAmount) || 0), 0
      );
    } else if (formData.services.option === 'services') {
      totalAmount = parseFloat(formData.services.itemizedData?.totalAmount) || 0;
    }
    
    updateFormData('payments', { amount: totalAmount });
  }, [formData.services, updateFormData]);

  // Validate payment step
  const validatePaymentStep = () => {
    const newErrors = {};
    
    if (!formData.payments.method?.trim()) {
      newErrors.method = 'Payment method is required';
    }
    
    if (!formData.payments.amount || parseFloat(formData.payments.amount) <= 0) {
      newErrors.amount = 'Valid amount is required';
    }
    
    setStepErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Clear specific error when field is updated
  const clearFieldError = (field) => {
    if (stepErrors[field]) {
      setStepErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleFieldChange = (field, value) => {
    updateFormData('payments', { [field]: value });
    
    // Clear error when user starts typing/selecting
    if (value && value.toString().trim() !== '') {
      clearFieldError(field);
    }
  };

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));
  };

  const paymentMethods = [
    { value: 'credit-card', label: 'Credit Card', icon: CreditCard },
    { value: 'bank-transfer', label: 'Bank Transfer', icon: Banknote },
    { value: 'paypal', label: 'PayPal', icon: DollarSign },
    { value: 'cash', label: 'Cash', icon: Banknote },
    { value: 'check', label: 'Check', icon: Banknote },
    { value: 'other', label: 'Other', icon: DollarSign },
  ];

  // Determine the source of the amount for display
  const getAmountSource = () => {
    if (formData.services.option === 'invoice') {
      const invoiceCount = formData.services.invoices?.length || 0;
      return invoiceCount > 1 
        ? `Total from ${invoiceCount} invoices` 
        : 'Total from invoice';
    } else if (formData.services.option === 'services') {
      return 'Total from itemized services';
    }
    return 'Calculated total';
  };

  const handleSubmit = () => {
    if (validatePaymentStep()) {
      nextStep();
    }
  };

  const selectedMethod = paymentMethods.find(m => m.value === formData.payments.method);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Payment Information
        </h1>
        <p className="text-muted-foreground">
          Configure how you would like to receive payments for this proposal.
        </p>
      </div>

      {/* Show validation errors */}
      {(stepErrors.method || stepErrors.amount) && (
        <Alert variant="destructive">
          <AlertDescription>
            <div className="font-semibold mb-1">Please fix the following errors:</div>
            {stepErrors.method && <div>• {stepErrors.method}</div>}
            {stepErrors.amount && <div>• {stepErrors.amount}</div>}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payment Details</CardTitle>
              <CardDescription>
                Configure how you would like to receive payments for this proposal.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="payment-method">
                  Payment Method <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.payments.method || ''}
                  onValueChange={(value) => {
                    handleFieldChange('method', value);
                    handleBlur('method');
                  }}
                >
                  <SelectTrigger 
                    id="payment-method"
                    className={stepErrors.method ? 'border-red-500' : ''}
                  >
                    <SelectValue placeholder="Select Payment Method" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.map((method) => (
                      <SelectItem key={method.value} value={method.value}>
                        <div className="flex items-center gap-2">
                          <method.icon className="h-4 w-4" />
                          {method.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {stepErrors.method && (
                  <p className="text-sm text-red-500">{stepErrors.method}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">
                  Total Amount <span className="text-red-500">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                    $
                  </span>
                  <Input
                    id="amount"
                    type="number"
                    value={formData.payments.amount || 0}
                    onChange={(e) => handleFieldChange('amount', parseFloat(e.target.value) || 0)}
                    className={`pl-7 ${stepErrors.amount ? 'border-red-500' : ''}`}
                    onBlur={() => handleBlur('amount')}
                    readOnly
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {stepErrors.amount || getAmountSource()}
                </p>
              </div>

              {/* Additional Payment Information based on method */}
              {formData.payments.method && (
                <div className="mt-4 p-4 bg-muted/50 rounded-lg border border-border">
                  <h4 className="font-semibold text-foreground mb-2 flex items-center gap-2">
                    {selectedMethod?.icon && <selectedMethod.icon className="h-4 w-4" />}
                    {selectedMethod?.label} Instructions
                  </h4>
                  <p className="text-sm text-muted-foreground mb-3">
                    {formData.payments.method === 'credit-card' && 
                      'Clients will be able to pay securely online using credit cards.'}
                    {formData.payments.method === 'bank-transfer' && 
                      'Provide your bank account details to clients for direct transfers.'}
                    {formData.payments.method === 'paypal' && 
                      'Clients will be redirected to PayPal to complete their payment.'}
                    {formData.payments.method === 'cash' && 
                      'Arrange for cash payment upon service completion or delivery.'}
                    {formData.payments.method === 'check' && 
                      'Provide your mailing address for clients to send checks.'}
                    {formData.payments.method === 'other' && 
                      'Specify any special payment instructions for your clients.'}
                  </p>
                  
                  {/* Additional fields for specific payment methods */}
                  {formData.payments.method === 'bank-transfer' && (
                    <div className="space-y-2">
                      <Label htmlFor="bank-details">Bank Account Details (Optional)</Label>
                      <Textarea
                        id="bank-details"
                        placeholder="Bank name, account number, routing number..."
                        onChange={(e) => handleFieldChange('bankDetails', e.target.value)}
                        value={formData.payments.bankDetails || ''}
                        rows={3}
                      />
                    </div>
                  )}
                  
                  {formData.payments.method === 'other' && (
                    <div className="space-y-2">
                      <Label htmlFor="special-instructions">Special Instructions (Optional)</Label>
                      <Textarea
                        id="special-instructions"
                        placeholder="Describe your preferred payment method..."
                        onChange={(e) => handleFieldChange('specialInstructions', e.target.value)}
                        value={formData.payments.specialInstructions || ''}
                        rows={3}
                      />
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payment Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Service Type:</span>
                <span className="text-sm font-medium text-foreground">
                  {formData.services.option === 'invoice' ? 'Invoicing' : 'Itemized Services'}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Amount:</span>
                <span className="text-sm font-medium text-foreground">
                  ${parseFloat(formData.payments.amount || 0).toFixed(2)}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Payment Method:</span>
                <span className="text-sm font-medium text-foreground">
                  {selectedMethod?.label || 'Not specified'}
                </span>
              </div>
              
              <Separator />
              
              <div className="flex justify-between items-center pt-2">
                <span className="text-base font-bold text-foreground">
                  Client Will Pay:
                </span>
                <span className="text-lg font-bold text-blue-600">
                  ${parseFloat(formData.payments.amount || 0).toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
        
        {/* Help Section */}
        <div className="lg:col-span-1">
          <Card className="bg-blue-50 border-blue-200">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center gap-2">
                💡 Payment Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="font-semibold text-blue-900 mb-1">Credit Card:</p>
                <p className="text-sm text-blue-800">Best for online payments and faster processing.</p>
              </div>
              <div>
                <p className="font-semibold text-blue-900 mb-1">Bank Transfer:</p>
                <p className="text-sm text-blue-800">Lower fees, good for large amounts.</p>
              </div>
              <div>
                <p className="font-semibold text-blue-900 mb-1">PayPal:</p>
                <p className="text-sm text-blue-800">Familiar to most clients, secure.</p>
              </div>
              <div>
                <p className="font-semibold text-blue-900 mb-1">Cash/Check:</p>
                <p className="text-sm text-blue-800">Traditional methods, may require more follow-up.</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

     
    </div>
  );
};

export default PaymentStep;