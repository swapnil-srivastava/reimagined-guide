import Link from "next/link";
import Image from "next/legacy/image";
import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBolt,
  faSun,
  faMoon,
  faArrowRightToBracket,
  faPencil,
  faChevronDown,
  faCog,
  faChevronRight,
  faChevronLeft,
  faShoppingCart,
  faBasketShopping,
  faReceipt,
  faHeart,
  faCalendarPlus,
  faClipboardCheck,
  faCalendarCheck,
} from "@fortawesome/free-solid-svg-icons";
import { CSSTransition } from "react-transition-group";
import { useSelector } from "react-redux";
// import { useTheme } from "next-themes"; // Replaced by useThemeSettings
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import FormControl from "@mui/material/FormControl";
import Select, { SelectChangeEvent } from "@mui/material/Select";

import "../styles/AwesomeNavBar.module.css";
import BasicTooltip from "./Tooltip";
import RoundButton from "./RoundButton";
import { RootState } from "../lib/interfaces/interface";
import { FormattedMessage, useIntl } from "react-intl";
import { useThemeSettings } from "../lib/use-theme-settings";
import ThemeColorPicker from "./ThemeColorPicker";
import { loginHref } from "../lib/login-redirect";

function AwesomeNavBar() {
  // TS infers type: (state: RootState) => boolean
  const selectUser = (state: RootState) => state.users;
  const { userInfo } = useSelector(selectUser);
  const { profile, session } = userInfo;
  const router = useRouter();

  const { mode, setMode } = useThemeSettings();
  const intl = useIntl();

  const { locales, asPath, locale: nextLocale } = useRouter();

  const [ currentLocale, setCurrentLocale] = useState(nextLocale);
  // Always use swapnil-odyssey-2.svg for consistent branding
  const logoSrc = "/swapnil-odyssey-2.svg";

  const handleChange = (event: SelectChangeEvent) => {
    setCurrentLocale(event.target.value as string);
  };

  return (
    <NavBar logoSrc={logoSrc}>
      <NavBarItem nextrouteurl>
        <div className="h-full flex items-center px-1">
          <FormControl size="small" sx={{ minWidth: 80 }}>
            <InputLabel
              id="demo-simple-select-label"
              sx={{ 
                color: 'var(--border-primary)',
                '&.Mui-focused': {
                  color: 'var(--border-primary)',
                },
                '&.MuiInputLabel-shrink': {
                  color: 'var(--border-primary)',
                }
              }}
            >
              Locale
            </InputLabel>
            <Select
              labelId="demo-simple-select-label"
              id="demo-simple-select"
              value={currentLocale}
              label="Locale"
              onChange={handleChange}
              size="small"
              sx={{ 
                color: 'var(--border-primary)',
                borderColor: 'var(--border-primary)',
                '& .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'var(--border-primary)',
                },
                '&:hover .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'var(--border-primary)',
                },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                  borderColor: 'var(--border-primary)',
                },
                '& .MuiSelect-icon': {
                  color: 'var(--border-primary)',
                },
                '& .MuiSelect-select': {
                  color: 'var(--border-primary)',
                },
                '& .MuiInputBase-input': {
                  color: 'var(--border-primary)',
                }
              }}
              MenuProps={{
                PaperProps: {
                  sx: {
                    maxHeight: 200,
                    width: 100,
                    border: 'none',
                    borderRadius: '4px',
                    backgroundColor: 'var(--bg-primary)',
                    '& .MuiMenu-list': {
                      backgroundColor: 'var(--bg-primary)',
                    }
                  }
                },
              }}
            >
              {locales.map((locale) => (
                <MenuItem
                  value={locale}
                  key={locale}
                  sx={{ 
                    color: 'var(--border-primary)',
                    backgroundColor: 'var(--bg-primary)',
                    '&:hover': {
                      backgroundColor: 'var(--bg-primary)',
                      filter: 'brightness(1.25)'
                    },
                    '&.Mui-selected': {
                      backgroundColor: 'var(--bg-primary)',
                      color: 'var(--border-primary)',
                      filter: 'brightness(1.25)'
                    },
                    '&.Mui-selected:hover': {
                      backgroundColor: 'var(--bg-primary)',
                      filter: 'brightness(1.4)'
                    }
                  }}
                >
                  <Link href={asPath} locale={locale} legacyBehavior>
                    {locale}
                  </Link>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </div>
      </NavBarItem>

      <NavBarItem nextrouteurl>
        <div className="flex items-center justify-center p-1">
          <ThemeColorPicker />
        </div>
      </NavBarItem>

      <NavBarItem
        onClick={() => setMode(mode === 'light' ? 'dark' : 'light')}
        icon={
          mode === "dark" ? (
            <BasicTooltip title={intl.formatMessage({
              id: 'nav-dark-mode-tooltip',
              description: 'Dark Mode',
              defaultMessage: 'Dark Mode'
            })} placement="bottom">
              <RoundButton>
                <FontAwesomeIcon icon={faMoon} size="lg" />
              </RoundButton>
            </BasicTooltip>
          ) : (
            <BasicTooltip title={intl.formatMessage({
              id: 'nav-light-mode-tooltip',
              description: 'Light Mode',
              defaultMessage: 'Light Mode'
            })} placement="bottom">
              <RoundButton>
                  <FontAwesomeIcon icon={faSun} size="lg" />
              </RoundButton>
            </BasicTooltip>
          )
        }
      />

      {/* Cart on every page; replaces the floating cart button on /products */}
      <NavBarItem nextrouteurl>
        <CartLink />
      </NavBarItem>

      {/* user is not signed-in or has not created username */}
      {!profile?.username && (
        <NavBarItem nextrouteurl>
          <Link href={loginHref(router.asPath)}>
            {/* Also in the dropdown, so the narrowest phones skip the icon */}
            <div className="hidden min-[375px]:flex w-[calc(2.5rem)] h-[calc(2.5rem)] items-center justify-center cursor-pointer rounded-full hover:bg-blog-white hover:bg-opacity-50 transition-colors">
              <BasicTooltip title={intl.formatMessage({
                id: 'nav-login-tooltip',
                description: 'Login',
                defaultMessage: 'Login'
              })} placement="bottom">
                <RoundButton>
                  <FontAwesomeIcon icon={faArrowRightToBracket} size="lg" />
                </RoundButton>
              </BasicTooltip>
            </div>
          </Link>
        </NavBarItem>
      )}

      {/* user is signed-in and has username */}
      {profile?.username && (
        <>
            <NavBarItem nextrouteurl>
              <Link href="/admin">
                {/* On phones this is in the dropdown, to make room for the cart */}
                <div className="hidden md:flex w-[calc(2.5rem)] h-[calc(2.5rem)] items-center justify-center cursor-pointer rounded-full hover:bg-blog-white hover:bg-opacity-50 transition-colors">
                  <BasicTooltip title={intl.formatMessage({
                    id: 'nav-write-post-tooltip',
                    description: 'Write a post',
                    defaultMessage: 'Write a post'
                  })} placement="bottom">
                    <RoundButton>
                      <FontAwesomeIcon icon={faPencil} size="lg" />
                    </RoundButton>
                  </BasicTooltip>
                </div>
              </Link>
            </NavBarItem>
            
            {/* Post approval queue - Only for authorized admin */}
            {session?.user?.id === process.env.NEXT_PUBLIC_SWAPNIL_ID && (
              <NavBarItem nextrouteurl>
                <Link href="/approve">
                  <div className="hidden md:flex w-[calc(2.5rem)] h-[calc(2.5rem)] items-center justify-center cursor-pointer rounded-full hover:bg-blog-white hover:bg-opacity-50 transition-colors">
                    <BasicTooltip title={intl.formatMessage({
                      id: 'nav-approve-posts-tooltip',
                      description: 'Tooltip for the link to the post approval queue',
                      defaultMessage: 'Approve posts'
                    })} placement="bottom">
                      <RoundButton>
                        <FontAwesomeIcon icon={faClipboardCheck} size="lg" />
                      </RoundButton>
                    </BasicTooltip>
                  </div>
                </Link>
              </NavBarItem>
            )}

            {/* Admin Events Management - Only for authorized admin */}
            {session?.user?.id === process.env.NEXT_PUBLIC_SWAPNIL_ID && (
              <NavBarItem nextrouteurl>
                <Link href="/admin/events">
                  <div className="hidden md:flex w-[calc(2.5rem)] h-[calc(2.5rem)] items-center justify-center cursor-pointer rounded-full hover:bg-blog-white hover:bg-opacity-50 transition-colors">
                    <BasicTooltip title={intl.formatMessage({
                      id: 'nav-admin-events-tooltip',
                      description: 'Manage Events',
                      defaultMessage: 'Manage Events'
                    })} placement="bottom">
                      <RoundButton>
                        <FontAwesomeIcon icon={faCalendarPlus} size="lg" />
                      </RoundButton>
                    </BasicTooltip>
                  </div>
                </Link>
              </NavBarItem>
            )}
          {/* user condition is ther because image src url is missing when clicking on sign out */}
          {profile?.username && (
            <NavBarItem nextrouteurl>
              <BasicTooltip title={profile?.full_name} placement="bottom">
                <div className="hidden min-[375px]:flex w-[calc(2.5rem)] h-[calc(2.5rem)] rounded-full cursor-pointer items-center justify-center overflow-hidden border-2 border-gray-400 hover:border-gray-500 transition-colors">
                  <Link href={`/${profile?.username}`} legacyBehavior>
                    {profile?.avatar_url ? (
                      <Image
                        width={32}
                        height={32}
                        src={profile.avatar_url}
                        alt=""
                        className="rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-[var(--color-primary)] rounded-full flex items-center justify-center text-white font-bold text-sm">
                        {profile?.username?.charAt(0).toUpperCase() || profile?.email?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                  </Link>
                </div>
              </BasicTooltip>
            </NavBarItem>
          )}
        </>
      )}

      <NavBarItem
        icon={
          <RoundButton>
            <FontAwesomeIcon icon={faChevronDown} size="lg" />
          </RoundButton>
        }
      >
        <DropdownMenu />
      </NavBarItem>
    </NavBar>
  );
}

function CartLink() {
  const intl = useIntl();
  const cartItems = useSelector((state: RootState) => state.cart?.cartItems) ?? [];
  // Units, the same number the cart page shows
  const count = cartItems.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  const label = intl.formatMessage(
    {
      id: "floating-cart-tooltip",
      description: "View cart tooltip",
      defaultMessage: "View Cart ({count} {count, plural, one {item} other {items}})",
    },
    { count }
  );

  return (
    <BasicTooltip title={label} placement="bottom">
      <Link
        href="/cart"
        aria-label={label}
        className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-blog-white hover:bg-opacity-50 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--text-primary)]"
      >
        <RoundButton>
          <FontAwesomeIcon icon={faShoppingCart} size="lg" />
        </RoundButton>
        {count > 0 && (
          <span
            data-testid="nav-cart-count"
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 min-w-[1.25rem] h-5 px-1 rounded-full bg-[var(--text-primary)] text-[var(--bg-primary)] text-xs leading-5 text-center font-poppins"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    </BasicTooltip>
  );
}

interface NavBarProps {
  children: React.ReactNode;
  logoSrc: string;
}

function NavBar({ children, logoSrc }: NavBarProps) {
  return (
    <nav
      className="w-full h-20 py-0 px-4
            bg-blog-white 
            text-blog-black
            drop-shadow-lg
            hover:drop-shadow-xl
            z-50 
            flex
            flex-row
            items-center
          "
    >
      {/* Dynamic logo based on theme with randomizer */}
      <div className="shrink-0 w-12 md:w-auto md:basis-1/3 flex items-center md:text-2xl md:m-1">
        <Link href="/" legacyBehavior>
          <Image
            width={75}
            height={75}
            src={logoSrc}
            alt="Swapnil's Odyssey"
            className="cursor-pointer transition-opacity duration-300 hover:opacity-80"
          />
        </Link>
      </div>
      <ul className="flex-1 min-w-0 h-full flex justify-end items-center">
        {children}
      </ul>
    </nav>
  );
}

function DropdownMenu({ closeDropdown }: { closeDropdown?: () => void }) {
  const selectUser = (state: RootState) => state.users;
  const { userInfo } = useSelector(selectUser);
  const { profile, session } = userInfo;
  const router = useRouter();

  const [activeMenu, setActiveMenu] = useState("main");
  const [menuHeight, setMenuHeight] = useState(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setMenuHeight(dropdownRef.current?.offsetHeight);
  }, []);

  function calcHeight(el) {
    const height = el.offsetHeight;
    setMenuHeight(height);
  }

  function DropdownItem(props) {
    return (
      <div
        className="flex h-12 p-2 rounded-lg items-center text-blog-black
      transition-colors duration-300 hover:bg-white hover:bg-opacity-10 dark:hover:bg-white dark:hover:bg-opacity-10 gap-x-1 cursor-pointer"
        onClick={() => {
          if (props.goToMenu) {
            setActiveMenu(props.goToMenu);
          } else if (props.onClick) {
            props.onClick();
            closeDropdown?.();
          }
        }}
      >
        {props.leftIcon && (
          <span className="w-[calc(4rem_*_0.5)] h-[calc(4rem_*_0.5)] p-0.5 m-0.5 rounded-full flex items-center justify-center transition-colors duration-300 hover:bg-white hover:bg-opacity-20 dark:hover:bg-white dark:hover:bg-opacity-20">
            {props.leftIcon}
          </span>
        )}

        {props.children}

        {props.rightIcon && (
          <span className="ml-auto w-[calc(4rem_*_0.5)] h-[calc(4rem_*_0.5)] p-0.5 m-0.5 rounded-full flex items-center justify-center transition-colors duration-300 hover:bg-white hover:bg-opacity-20 dark:hover:bg-white dark:hover:bg-opacity-20">
            {props.rightIcon}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className="absolute top-12 w-80 -translate-x-2/4 
          overflow-hidden rounded-lg 
          transition-height
          bg-blog-white 
          text-blog-black
          drop-shadow-lg
          hover:drop-shadow-xl
          z-55"
      style={{ height: menuHeight }}
      ref={dropdownRef}
    >
      <CSSTransition
        in={activeMenu === "main"}
        timeout={500}
        classNames="menu-primary"
        unmountOnExit
        onEnter={(el) => calcHeight(el)}
        onEntered={(el) => calcHeight(el)}
        onEntering={(el) => calcHeight(el)}
      >
        <div className="menu p-4">
          {profile?.id && (
            <DropdownItem
              onClick={() => router.push(`/${profile?.username}`)}
            >
              <div className="flex items-center gap-x-1">
                <div className="w-9 h-9 rounded-full cursor-pointer flex items-center justify-center overflow-hidden bg-blog-white border border-blog-black">
                  {profile?.avatar_url ? (
                    <Image
                      width={200}
                      height={200}
                      src={profile.avatar_url}
                      alt={profile?.full_name || "Profile"}
                    />
                  ) : (
                    <div className="w-full h-full bg-[var(--color-primary)] rounded-full flex items-center justify-center text-white font-bold text-sm">
                      {profile?.username?.charAt(0).toUpperCase() || profile?.email?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                </div>
                <FormattedMessage
                  id="nav-bar-my-profile"
                  description="My Profile"
                  defaultMessage="My Profile"
                />
              </div>
            </DropdownItem>
          )}

          {profile?.username && (
            <div className="md:hidden">
              <DropdownItem
                leftIcon={<FontAwesomeIcon icon={faPencil} size="lg" />}
                onClick={() => router.push('/admin')}
              >
                <FormattedMessage
                  id="nav-write-post-tooltip"
                  description="Write a post"
                  defaultMessage="Write a post"
                />
              </DropdownItem>
            </div>
          )}

          {profile?.id && (
            <DropdownItem
              leftIcon={<FontAwesomeIcon icon={faReceipt} size="lg" />}
              onClick={() => router.push('/orders')}
            >
              <FormattedMessage
                id="nav-bar-my-orders"
                description="Link to the customer's order history"
                defaultMessage="My Orders"
              />
            </DropdownItem>
          )}

          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faArrowRightToBracket} size="lg" />}
            onClick={() => router.push(profile?.id ? '/enter' : loginHref(router.asPath))}
          >
            {profile?.id && profile?.id ? 
              <FormattedMessage
                id="nav-bar-sign-out-text"
                description="Sign Out"
                defaultMessage="Sign Out"
              /> : <FormattedMessage
                id="nav-bar-login-text"
                description="Login"
                defaultMessage="Login"
              />}
          </DropdownItem>

          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faBasketShopping} size="lg" />}
            onClick={() => router.push('/products')}
          >
            <FormattedMessage
              id="nav-bar-products-text"
              description="Products"
              defaultMessage="Products"
            />
          </DropdownItem>

          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faShoppingCart} size="lg" />}
            onClick={() => router.push('/cart')}
          >
            <FormattedMessage
              id="nav-bar-cart-text"
              description="Cart"
              defaultMessage="Cart"
            />
          </DropdownItem>
          
          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faHeart} size="lg" />}
            onClick={() => router.push('/favorites')}
          >
            <FormattedMessage
              id="nav-bar-favorites-text"
              description="Favorites"
              defaultMessage="Favorites"
            />
          </DropdownItem>

          {/* Invite Navigation */}
          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faCalendarCheck} size="lg" />}
            onClick={() => router.push('/invite')}
          >
            <FormattedMessage
              id="nav-bar-invite-text"
              description="Invites"
              defaultMessage="Invites"
            />
          </DropdownItem>

          {/* Post approval queue - Only for authorized admin */}
          {session?.user?.id === process.env.NEXT_PUBLIC_SWAPNIL_ID && (
            <DropdownItem
              leftIcon={<FontAwesomeIcon icon={faClipboardCheck} size="lg" />}
              onClick={() => router.push('/approve')}
            >
              <FormattedMessage
                id="nav-bar-approve-posts-text"
                description="Dropdown link to the post approval queue"
                defaultMessage="Approve posts"
              />
            </DropdownItem>
          )}

          {/* Admin Events Management - Only for authorized admin */}
          {session?.user?.id === process.env.NEXT_PUBLIC_SWAPNIL_ID && (
            <DropdownItem
              leftIcon={<FontAwesomeIcon icon={faCalendarPlus} size="lg" />}
              onClick={() => router.push('/admin/events')}
            >
              <FormattedMessage
                id="nav-bar-admin-events-text"
                description="Manage Events"
                defaultMessage="Manage Events"
              />
            </DropdownItem>
          )}

          {/* <DropdownItem
            leftIcon={
              <RoundButton>
                <FontAwesomeIcon icon={faCog} size="lg" />
              </RoundButton>
            }
            rightIcon={
              <RoundButton>
                <FontAwesomeIcon icon={faChevronRight} size="lg" />
              </RoundButton>
            }
            goToMenu="settings"
          >
            <FormattedMessage
                id="nav-bar-setting-text"
                description="Settings" // Description should be a string literal
                defaultMessage="Setting" // Message should be a string literal
                />
          </DropdownItem> */}

        </div>
      </CSSTransition>

      <CSSTransition
        in={activeMenu === "settings"}
        timeout={500}
        classNames="menu-secondary"
        unmountOnExit
        onEnter={(el) => calcHeight(el)}
        onEntered={(el) => calcHeight(el)}
        onEntering={(el) => calcHeight(el)}
      >
        <div className="menu p-4">
          <DropdownItem
            goToMenu="main"
            leftIcon={<FontAwesomeIcon icon={faChevronLeft} size="lg" />}
          >
            <h2>
              <FormattedMessage
                id="navbar-my-tutorial"
                description="My Tutorial"
                defaultMessage="My Tutorial"
              />
            </h2>
          </DropdownItem>
          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faBolt} size="lg" />}
          >
            <FormattedMessage
              id="navbar-tutorial-html"
              description="HTML tutorial"
              defaultMessage="HTML"
            />
          </DropdownItem>
          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faBolt} size="lg" />}
          >
            <FormattedMessage
              id="navbar-tutorial-css"
              description="CSS tutorial"
              defaultMessage="CSS"
            />
          </DropdownItem>
          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faBolt} size="lg" />}
          >
            <FormattedMessage
              id="navbar-tutorial-javascript"
              description="JavaScript tutorial"
              defaultMessage="JavaScript"
            />
          </DropdownItem>
          <DropdownItem
            leftIcon={<FontAwesomeIcon icon={faBolt} size="lg" />}
          >
            <FormattedMessage
              id="navbar-tutorial-awesome"
              description="Awesome tutorial"
              defaultMessage="Awesome!"
            />
          </DropdownItem>
        </div>
      </CSSTransition>
    </div>
  );
}

function NavBarItem({ nextrouteurl, children, ...props }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const closeDropdown = () => setOpen(false);

  return (
    <li className="flex items-center h-full" ref={dropdownRef}>
      <div
        className="h-full flex items-center justify-center md:px-1"
      >
        {nextrouteurl && children}
        {!nextrouteurl && (
          <div
            className="w-[calc(2.5rem)] h-[calc(2.5rem)] flex items-center justify-center cursor-pointer rounded-full hover:bg-blog-white hover:bg-opacity-50 transition-colors"
            onClick={props.onClick || (() => setOpen(!open))}
          >
            {props.icon}
          </div>
        )}
        {open && React.isValidElement(children) 
          ? React.cloneElement(children, { closeDropdown })
          : open && children
        }
      </div>
    </li>
  );
}

export default AwesomeNavBar;
