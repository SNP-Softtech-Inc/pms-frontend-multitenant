
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Eye, 
  EyeOff, 
  CheckCircle, 
  AlertCircle,
  Loader2
} from 'lucide-react';
import { useToastContext } from '../../context/ToastContext';
import { authAPI } from '../../services/api';
import axios from 'axios';
import logger from "../../lib/logger";
const ActivateAccount = () => {
  const { id, token } = useParams();
  const navigate = useNavigate();
  const {showToast}=useToastContext()
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(true);
  const [error, setError] = useState('');
  const [teamMemberData, setTeamMemberData] = useState(null);
  const AUTH_USER_URL = process.env.REACT_APP_AUTH_USER;

  // Password fields
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Password validation
  const [passwordValidation, setPasswordValidation] = useState({
    hasMinLength: false,
    hasNumber: false,
    hasUppercase: false,
    hasLowercase: false,
    hasSymbol: false
  });

  // Steps
  const [activeStep, setActiveStep] = useState(0);
  const steps = ['Validate Link', 'Set Password', 'Activation Complete'];

  // Validate token on load
  useEffect(() => {
    validateToken();
  }, []);

  // Password validation effect
  useEffect(() => {
    setPasswordValidation({
      hasMinLength: password.length >= 8,
      hasNumber: /\d/.test(password),
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasSymbol: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    });
  }, [password]);

  const validateToken = async () => {
    setValidating(true);
    setError('');
    
    try {
      // const response = await authAPI.validateActivationToken(id, token);
      const { data } = await axios.get(
  `${AUTH_USER_URL}/api/teammember/validate-activation/${id}/${token}`,
  {
    withCredentials: true,
  }
);
      // if (response.data.success) {
      //   setTeamMemberData(response.data.data);
      //   setActiveStep(1);
      //   showToast({
      //     title: "Link Verified",
      //     description: "Link verified successfully! Please set your password.",
      //     type: "success",
      //   });
      // }
      if (data.success) {
  setTeamMemberData(data.data);
setActiveStep(1);
  showToast({
    title: "Link Verified",
    description: "Link verified successfully! Please set your password.",
    type: "success",
  });
}
    } catch (error) {
      logger.error('Validation error:', error);
      const errorMessage = error.response?.data?.message || 'Invalid or expired activation link';
      setError(errorMessage);
      setActiveStep(-1);
      showToast({
        title: "Error",
        description: errorMessage,
        type: "error",
      });
    } finally {
      setValidating(false);
    }
  };

  
const handleActivate = async (e) => {
  e.preventDefault();

  const isValid = Object.values(passwordValidation).every(
    (v) => v === true
  );

  if (!isValid) {
    showToast({
      title: "Password requirements not met",
      description: "Please meet all password requirements.",
      type: "error",
    });
    return;
  }

  if (password !== confirmPassword) {
    showToast({
      title: "Passwords do not match",
      description: "Please ensure both passwords are identical.",
      type: "error",
    });
    return;
  }

  setLoading(true);
  setError("");

  try {
    // const response = await authAPI.activateTeamMember(
    //   id,
    //   token,
    //   password,
    //   confirmPassword
    // );
const { data } = await axios.post(
  `${AUTH_USER_URL}/api/teammember/activate-team-member/${id}/${token}`,
  {
    password,
    confirmPassword,
  },
  {
    withCredentials: true,
  }
);
    if (data.success) {
setActiveStep(2);
      showToast({
        title: "Account activated successfully!",
        description: "You can now sign in with your account.",
        type: "success",
      });

     navigate("/login");
    }
  } catch (error) {
    logger.error("Activation error:", error);

    const errorMessage =
      error.response?.data?.message || "Activation failed";

    setError(errorMessage);

    showToast({
      title: "Activation failed",
      description: errorMessage,
      type: "error",
    });
  } finally {
    setLoading(false);
  }
};
  const handleResendActivation = async () => {
    if (!teamMemberData?.teamMemberId) {
      showToast({
        title: "Team member ID not found",
        description: "Unable to resend activation email.",
        type: "error",
      });
      return;
    }

    setLoading(true);
    try {
      await authAPI.resendActivation(teamMemberData.teamMemberId);
      showToast({
        title: "Email sent!",
        description: "New activation email sent! Please check your inbox.",
        type: "success",
      });
    } catch (error) {
      logger.error('Resend error:', error);
      showToast({
        title: "Failed to resend email",
        description: error.response?.data?.message || 'Failed to resend activation email',
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  if (validating) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (activeStep === -1) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-muted/50 p-2">
        <div className="bg-card rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-600 mb-2">
            Invalid Activation Link
          </h2>
          <p className="text-muted-foreground mb-4">
            {error || 'This activation link is invalid or has expired.'}
          </p>
          <p className="text-sm text-muted-foreground mb-6">
            Please contact your administrator to request a new activation link.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/login')}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2"
            >
              Go to Login
            </button>
            <button
              onClick={handleResendActivation}
              disabled={loading}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-9 px-4 py-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Resend Email
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 p-2">
      <div className="max-w-lg w-full bg-card rounded-lg shadow-lg">
        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-[#043a77] mb-2">
              PMS Solutions
            </h1>
            <h2 className="text-lg text-muted-foreground">
              Account Activation
            </h2>
          </div>

          {/* Stepper */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {steps.map((label, index) => (
                <div key={label} className="flex flex-col items-center flex-1">
                  <div className="relative flex items-center justify-center w-full">
                    {index !== 0 && (
                      <div className={`absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 ${
                        index <= activeStep ? 'bg-primary' : 'bg-input'
                      }`} style={{ left: '-50%', right: '50%' }} />
                    )}
                    <div className={`relative z-10 flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold ${
                      index < activeStep 
                        ? 'bg-primary text-white' 
                        : index === activeStep 
                          ? 'bg-primary text-white ring-4 ring-primary/20'
                          : 'bg-input text-muted-foreground'
                    }`}>
                      {index < activeStep ? (
                        <CheckCircle className="h-5 w-5" />
                      ) : (
                        index + 1
                      )}
                    </div>
                    <div className={`absolute -bottom-6 text-xs font-medium whitespace-nowrap ${
                      index === activeStep ? 'text-primary' : 'text-muted-foreground'
                    }`}>
                      {label}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Team Member Info */}
{teamMemberData && activeStep >= 1 && (
            <div className="bg-muted/50 rounded-lg border p-4 mb-6">
              <p className="text-sm font-medium text-muted-foreground mb-2">
                Account Details
              </p>
              <p className="text-sm">
                <strong>Name:</strong> {teamMemberData.firstName} {teamMemberData.lastName}
              </p>
              <p className="text-sm">
                <strong>Email:</strong> {teamMemberData.email}
              </p>
              <p className="text-sm">
                <strong>Role:</strong> {teamMemberData.role}
              </p>
              <p className="text-sm">
                <strong>Firm:</strong> {teamMemberData.firmName}
              </p>
            </div>
          )}

          {error && (
            <div className="mb-6 p-3 rounded-md bg-red-50 text-red-600 text-sm border border-red-200 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
              <button 
                onClick={() => setError('')}
                className="ml-auto text-red-600 hover:text-red-800"
              >
                ×
              </button>
            </div>
          )}

          {/* Step 1: Set Password */}
          {activeStep === 1 && (
            <form onSubmit={handleActivate}>
              <p className="text-sm text-muted-foreground mb-4">
                Please set a strong password for your account. You'll use this password to log in.
              </p>

              <div className="mb-4">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 block mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pr-10"
                    placeholder="Enter password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="mb-4 space-y-1">
                <div className="flex items-center gap-1 text-xs">
                  <CheckCircle className={`h-3 w-3 ${passwordValidation.hasMinLength ? 'text-green-500' : 'text-muted-foreground/70'}`} />
                  <span className={passwordValidation.hasMinLength ? 'text-green-600' : 'text-muted-foreground'}>
                    At least 8 characters
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <CheckCircle className={`h-3 w-3 ${passwordValidation.hasNumber ? 'text-green-500' : 'text-muted-foreground/70'}`} />
                  <span className={passwordValidation.hasNumber ? 'text-green-600' : 'text-muted-foreground'}>
                    Contains at least one number
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <CheckCircle className={`h-3 w-3 ${passwordValidation.hasUppercase ? 'text-green-500' : 'text-muted-foreground/70'}`} />
                  <span className={passwordValidation.hasUppercase ? 'text-green-600' : 'text-muted-foreground'}>
                    Contains at least one uppercase letter
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <CheckCircle className={`h-3 w-3 ${passwordValidation.hasLowercase ? 'text-green-500' : 'text-muted-foreground/70'}`} />
                  <span className={passwordValidation.hasLowercase ? 'text-green-600' : 'text-muted-foreground'}>
                    Contains at least one lowercase letter
                  </span>
                </div>
                <div className="flex items-center gap-1 text-xs">
                  <CheckCircle className={`h-3 w-3 ${passwordValidation.hasSymbol ? 'text-green-500' : 'text-muted-foreground/70'}`} />
                  <span className={passwordValidation.hasSymbol ? 'text-green-600' : 'text-muted-foreground'}>
                    Contains at least one special character
                  </span>
                </div>
              </div>

              <div className="mb-6">
                <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 block mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    className={`flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 pr-10 ${
                      confirmPassword && password !== confirmPassword 
                        ? 'border-red-500 focus-visible:ring-red-500' 
                        : 'border-input'
                    }`}
                    placeholder="Confirm password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    disabled={loading}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {confirmPassword && password !== confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2 disabled:opacity-50"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Activate Account
              </button>

              {/* <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={handleResendActivation}
                  disabled={loading}
                  className="text-sm text-primary hover:text-primary/80 underline-offset-4 hover:underline"
                >
                  Resend Activation Email
                </button>
              </div> */}
            </form>
          )}

          {/* Step 2: Activation Complete */}
          {activeStep === 2 && (
            <div className="text-center">
              <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-green-600 mb-2">
                Activation Complete!
              </h2>
              <p className="text-muted-foreground mb-2">
                Your account has been successfully activated.
              </p>
              <p className="text-sm text-muted-foreground mb-6">
                You will be redirected to the login page in a few seconds...
              </p>
              <button
                onClick={() => navigate('/login')}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2"
              >
                Go to Login Now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ActivateAccount;


// import React, { useState, useEffect } from "react";
// import { useParams, useNavigate } from "react-router-dom";
// import {
//   Eye,
//   EyeOff,
//   CheckCircle,
//   AlertCircle,
//   Loader2,
// } from "lucide-react";
// import axios from "axios";
// import { useToastContext } from "../../context/ToastContext";
// import { authAPI } from "../../services/api";

// const ActivateAccount = () => {
//   const { id, token } = useParams();
//   const navigate = useNavigate();
//   const { showToast } = useToastContext();

//   const AUTH_USER_URL = process.env.REACT_APP_AUTH_USER;

//   const [loading, setLoading] = useState(false);
//   const [validating, setValidating] = useState(true);

//   const [error, setError] = useState("");
//   const [teamMemberData, setTeamMemberData] = useState(null);

//   // -1 = invalid link
//   // 0 = set password
//   // 1 = activation complete
//   const [activeStep, setActiveStep] = useState(0);

//   // Password fields
//   const [password, setPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");

//   const [showPassword, setShowPassword] = useState(false);
//   const [showConfirmPassword, setShowConfirmPassword] =
//     useState(false);

//   // Password validation
//   const [passwordValidation, setPasswordValidation] = useState({
//     hasMinLength: false,
//     hasNumber: false,
//     hasUppercase: false,
//     hasLowercase: false,
//     hasSymbol: false,
//   });


//   // Validate activation token when page loads
//   useEffect(() => {
//     validateToken();
//   }, []);


//   // Password validation
//   useEffect(() => {
//     setPasswordValidation({
//       hasMinLength: password.length >= 8,
//       hasNumber: /\d/.test(password),
//       hasUppercase: /[A-Z]/.test(password),
//       hasLowercase: /[a-z]/.test(password),
//       hasSymbol: /[!@#$%^&*(),.?":{}|<>]/.test(password),
//     });
//   }, [password]);



//   // Validate activation link
//   const validateToken = async () => {
//     setValidating(true);
//     setError("");

//     try {
//       const { data } = await axios.get(
//         `${AUTH_USER_URL}/api/teammember/validate-activation/${id}/${token}`,
//         {
//           withCredentials: true,
//         }
//       );

//       console.log("Activation validation response:", data);


//       if (data.success) {
//         setTeamMemberData(data.data);

//         // Directly open password setup
//         setActiveStep(0);

//         showToast({
//           title: "Link Verified",
//           description:
//             "Link verified successfully! Please set your password.",
//           type: "success",
//         });
//       }

//     } catch (error) {
//       console.error("Validation error:", error);

//       const errorMessage =
//         error.response?.data?.message ||
//         "Invalid or expired activation link";

//       setError(errorMessage);

//       // Show invalid activation page
//       setActiveStep(-1);

//       showToast({
//         title: "Error",
//         description: errorMessage,
//         type: "error",
//       });

//     } finally {
//       setValidating(false);
//     }
//   };



//   // Activate account
//   const handleActivate = async (e) => {
//     e.preventDefault();


//     const isValid = Object.values(passwordValidation).every(
//       (value) => value === true
//     );


//     if (!isValid) {
//       showToast({
//         title: "Password requirements not met",
//         description:
//           "Please meet all password requirements.",
//         type: "error",
//       });

//       return;
//     }


//     if (password !== confirmPassword) {
//       showToast({
//         title: "Passwords do not match",
//         description:
//           "Please ensure both passwords are identical.",
//         type: "error",
//       });

//       return;
//     }


//     setLoading(true);
//     setError("");


//     try {

//       const { data } = await axios.post(
//         `${AUTH_USER_URL}/api/teammember/activate-team-member/${id}/${token}`,
//         {
//           password,
//           confirmPassword,
//         },
//         {
//           withCredentials: true,
//         }
//       );


//       console.log("Activation response:", data);


//       if (data.success) {

//         setActiveStep(1);

//         showToast({
//           title: "Account activated successfully!",
//           description:
//             "You can now sign in with your account.",
//           type: "success",
//         });

//       }


//     } catch (error) {

//       console.error("Activation error:", error);


//       const errorMessage =
//         error.response?.data?.message ||
//         "Activation failed";


//       setError(errorMessage);


//       showToast({
//         title: "Activation failed",
//         description: errorMessage,
//         type: "error",
//       });


//     } finally {
//       setLoading(false);
//     }
//   };



//   // Resend activation email
//   const handleResendActivation = async () => {

//     if (!teamMemberData?.teamMemberId) {

//       showToast({
//         title: "Team member ID not found",
//         description:
//           "Unable to resend activation email.",
//         type: "error",
//       });

//       return;
//     }


//     setLoading(true);


//     try {

//       await authAPI.resendActivation(
//         teamMemberData.teamMemberId
//       );


//       showToast({
//         title: "Email sent!",
//         description:
//           "New activation email sent! Please check your inbox.",
//         type: "success",
//       });


//     } catch (error) {

//       console.error(
//         "Resend activation error:",
//         error
//       );


//       showToast({
//         title: "Failed to resend email",
//         description:
//           error.response?.data?.message ||
//           "Failed to resend activation email",
//         type: "error",
//       });


//     } finally {

//       setLoading(false);

//     }
//   };



//   // Loading screen
//   if (validating) {
//     return (
//       <div className="flex justify-center items-center h-screen">
//         <Loader2 className="h-8 w-8 animate-spin text-primary" />
//       </div>
//     );
//   }



//   // Invalid link screen
//   if (activeStep === -1) {
//     return (
//       <div className="flex justify-center items-center min-h-screen bg-muted/50 p-2">
//         <div className="bg-card rounded-lg shadow-lg p-8 max-w-md w-full text-center">

//           <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />

//           <h2 className="text-2xl font-bold text-red-600 mb-2">
//             Invalid Activation Link
//           </h2>

//           <p className="text-muted-foreground mb-4">
//             {error ||
//               "This activation link is invalid or has expired."}
//           </p>

//           <p className="text-sm text-muted-foreground mb-6">
//             Please contact your administrator to request a new activation link.
//           </p>


//           <div className="flex gap-3 justify-center">

//             <button
//               onClick={() => navigate("/login")}
//               className="h-9 px-4 py-2 rounded-md bg-primary text-white"
//             >
//               Go to Login
//             </button>


//             <button
//               onClick={handleResendActivation}
//               disabled={loading}
//               className="h-9 px-4 py-2 rounded-md border disabled:opacity-50"
//             >
//               {loading && (
//                 <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
//               )}
//               Resend Email
//             </button>

//           </div>

//         </div>
//       </div>
//     );
//   }
//     return (
//     <div className="min-h-screen flex items-center justify-center bg-muted/50 p-2">
//       <div className="max-w-lg w-full bg-card rounded-lg shadow-lg">

//         <div className="p-6 sm:p-8">

//           {/* Header */}
//           <div className="text-center mb-8">

//             <h1 className="text-3xl font-bold text-[#043a77] mb-2">
//               PMS Solutions
//             </h1>

//             <h2 className="text-lg text-muted-foreground">
//               Account Activation
//             </h2>

//           </div>



//           {/* Account Details */}
//           {teamMemberData && activeStep === 0 && (
//             <div className="bg-muted/50 rounded-lg border p-4 mb-6">

//               <p className="text-sm font-medium text-muted-foreground mb-2">
//                 Account Details
//               </p>


//               <p className="text-sm">
//                 <strong>Name:</strong>{" "}
//                 {teamMemberData.firstName}{" "}
//                 {teamMemberData.lastName}
//               </p>


//               <p className="text-sm">
//                 <strong>Email:</strong>{" "}
//                 {teamMemberData.email}
//               </p>


//               <p className="text-sm">
//                 <strong>Role:</strong>{" "}
//                 {teamMemberData.role}
//               </p>


//               <p className="text-sm">
//                 <strong>Firm:</strong>{" "}
//                 {teamMemberData.firmName}
//               </p>

//             </div>
//           )}



//           {/* Error message */}
//           {error && (
//             <div className="mb-6 p-3 rounded-md bg-red-50 text-red-600 text-sm border border-red-200 flex items-start gap-2">

//               <AlertCircle className="h-4 w-4 mt-0.5" />

//               <span>
//                 {error}
//               </span>


//               <button
//                 onClick={() => setError("")}
//                 className="ml-auto"
//               >
//                 ×
//               </button>

//             </div>
//           )}




//           {/* Set Password Step */}
//           {activeStep === 0 && (

//             <form onSubmit={handleActivate}>


//               <p className="text-sm text-muted-foreground mb-4">
//                 Please set a strong password for your account.
//                 You'll use this password to log in.
//               </p>



//               {/* Password */}
//               <div className="mb-4">

//                 <label className="text-sm font-medium block mb-2">
//                   Password
//                 </label>


//                 <div className="relative">

//                   <input
//                     type={
//                       showPassword
//                         ? "text"
//                         : "password"
//                     }
//                     value={password}
//                     onChange={(e) =>
//                       setPassword(e.target.value)
//                     }
//                     disabled={loading}
//                     placeholder="Enter password"
//                     className="h-9 w-full rounded-md border px-3 pr-10 text-sm"
//                   />


//                   <button
//                     type="button"
//                     onClick={() =>
//                       setShowPassword(!showPassword)
//                     }
//                     className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
//                   >

//                     {
//                       showPassword
//                         ? <EyeOff className="h-4 w-4" />
//                         : <Eye className="h-4 w-4" />
//                     }

//                   </button>

//                 </div>

//               </div>




//               {/* Password Rules */}
//               <div className="mb-4 space-y-1">


//                 {[
//                   [
//                     passwordValidation.hasMinLength,
//                     "At least 8 characters"
//                   ],
//                   [
//                     passwordValidation.hasNumber,
//                     "Contains at least one number"
//                   ],
//                   [
//                     passwordValidation.hasUppercase,
//                     "Contains at least one uppercase letter"
//                   ],
//                   [
//                     passwordValidation.hasLowercase,
//                     "Contains at least one lowercase letter"
//                   ],
//                   [
//                     passwordValidation.hasSymbol,
//                     "Contains at least one special character"
//                   ]

//                 ].map(([valid, text]) => (

//                   <div
//                     key={text}
//                     className="flex items-center gap-1 text-xs"
//                   >

//                     <CheckCircle
//                       className={`h-3 w-3 ${
//                         valid
//                           ? "text-green-500"
//                           : "text-muted-foreground/70"
//                       }`}
//                     />


//                     <span
//                       className={
//                         valid
//                           ? "text-green-600"
//                           : "text-muted-foreground"
//                       }
//                     >
//                       {text}
//                     </span>


//                   </div>

//                 ))}


//               </div>





//               {/* Confirm Password */}
//               <div className="mb-6">

//                 <label className="text-sm font-medium block mb-2">
//                   Confirm Password
//                 </label>


//                 <div className="relative">


//                   <input
//                     type={
//                       showConfirmPassword
//                         ? "text"
//                         : "password"
//                     }
//                     value={confirmPassword}
//                     onChange={(e) =>
//                       setConfirmPassword(e.target.value)
//                     }
//                     disabled={loading}
//                     placeholder="Confirm password"
//                     className={`h-9 w-full rounded-md border px-3 pr-10 text-sm ${
//                       confirmPassword &&
//                       password !== confirmPassword
//                         ? "border-red-500"
//                         : ""
//                     }`}
//                   />


//                   <button
//                     type="button"
//                     onClick={() =>
//                       setShowConfirmPassword(
//                         !showConfirmPassword
//                       )
//                     }
//                     className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
//                   >

//                     {
//                       showConfirmPassword
//                         ? <EyeOff className="h-4 w-4" />
//                         : <Eye className="h-4 w-4" />
//                     }

//                   </button>


//                 </div>


//                 {
//                   confirmPassword &&
//                   password !== confirmPassword && (

//                     <p className="text-xs text-red-500 mt-1">
//                       Passwords do not match
//                     </p>

//                   )
//                 }


//               </div>





//               <button
//                 type="submit"
//                 disabled={loading}
//                 className="w-full h-9 rounded-md bg-primary text-white disabled:opacity-50"
//               >

//                 {
//                   loading && (
//                     <Loader2 className="h-4 w-4 animate-spin inline mr-2" />
//                   )
//                 }

//                 Activate Account

//               </button>





//               <div className="mt-4 text-center">

//                 <button
//                   type="button"
//                   onClick={handleResendActivation}
//                   disabled={loading}
//                   className="text-sm text-primary underline"
//                 >
//                   Resend Activation Email
//                 </button>

//               </div>



//             </form>

//           )}







//           {/* Activation Complete */}
//           {activeStep === 1 && (

//             <div className="text-center">


//               <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />


//               <h2 className="text-2xl font-bold text-green-600 mb-2">
//                 Activation Complete!
//               </h2>


//               <p className="text-muted-foreground mb-2">
//                 Your account has been successfully activated.
//               </p>


//               <p className="text-sm text-muted-foreground mb-6">
//                 You can now login with your email and password.
//               </p>



//               <button
//                 onClick={() => navigate("/login")}
//                 className="h-9 px-4 py-2 rounded-md bg-primary text-white"
//               >
//                 Go to Login Now
//               </button>


//             </div>

//           )}



//         </div>

//       </div>

//     </div>
//   );
// };


// export default ActivateAccount;