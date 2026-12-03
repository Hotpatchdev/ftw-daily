import React from 'react';

const VibrantIconLogo = props => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="35"
      height="35"
      viewBox="0 0 35 35"
      {...props}
    >
      <g fill="none" fillRule="evenodd" stroke="none" strokeWidth="1">
        <g fillRule="nonzero">
          <circle
            cx="8.5"
            cy="25.51"
            r="8.5"
            fill="#36CE68"
            opacity="0.8"
          ></circle>
          <circle
            cx="25.51"
            cy="25.51"
            r="8.5"
            fill="#AC2858"
            opacity="0.8"
          ></circle>
          <path
            fill="#FFD33D"
            d="M8.5 17.01H25.51V34.02H8.5z"
            opacity="0.8"
          ></path>
          <circle
            cx="25.51"
            cy="8.5"
            r="8.5"
            fill="#12AEBB"
            opacity="0.75"
          ></circle>
          <path
            fill="#36CE68"
            d="M17.01 8.5H34.02V25.51H17.01z"
            opacity="0.8"
          ></path>
          <circle
            cx="8.5"
            cy="8.5"
            r="8.5"
            fill="#FFD33D"
            opacity="0.8"
          ></circle>
          <path fill="#12AEBB" d="M0 8.5H17.01V25.51H0z" opacity="0.75"></path>
          <path fill="#AC2858" d="M8.5 0H25.51V17.01H8.5z" opacity="0.8"></path>
        </g>
      </g>
    </svg>
  );
};


export default VibrantIconLogo;